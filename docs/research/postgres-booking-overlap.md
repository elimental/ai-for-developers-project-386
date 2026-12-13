# Защита от пересечений бронирований в PostgreSQL

Тикет: [#3 Исследование: защита от пересечений бронирований в PostgreSQL](https://github.com/elimental/ai-for-developers-project-386/issues/3).
Стек: Spring Boot 4.2.0 (Spring Framework 7.1.0), Spring Data JDBC, PostgreSQL 17, без Flyway/Liquibase (`spring.sql.init`).

Пометки: **[док]** — подтверждено первичным источником (ссылка), **[опыт]** — проверено вручную на `postgres:17` в Docker / против `spring-jdbc 7.1.0` из локального `~/.m2`.

## Короткий вывод

Рекомендация: **exclusion constraint по выражению `tstzrange(start_at, end_at)`** на таблице бронирований. БД сама гарантирует непересечение любых интервалов (тип встречи в ограничение не входит), в том числе при одновременных запросах. Приложение ловит `DataIntegrityViolationException`, у которой первопричина — `PSQLException` с SQLState `23P01`, и отвечает 409. Расширение `btree_gist` для этого **не нужно**.

## 1. Exclusion constraint

- Ограничение исключения гарантирует, что для любой пары строк хотя бы одно сравнение заданным оператором даёт false/null; `&&` на диапазонах = «не пересекаются». Реализуется индексом с тем же именем, что у ограничения. [док: [CREATE TABLE — EXCLUDE](https://www.postgresql.org/docs/17/sql-createtable.html), [5.5.6](https://www.postgresql.org/docs/17/ddl-constraints.html#DDL-CONSTRAINTS-EXCLUSION), [8.17.10](https://www.postgresql.org/docs/17/rangetypes.html#RANGETYPES-CONSTRAINT)]
- Пример из документации: `EXCLUDE USING GIST (during WITH &&)` на `tsrange`; встроенный тип для времени с поясом — `tstzrange`. [док: [8.17 Range Types](https://www.postgresql.org/docs/17/rangetypes.html)]
- `btree_gist` нужен только чтобы добавить в то же ограничение скалярные колонки с `WITH =` (например «в рамках одной комнаты»). Для глобального непересечения (наш случай: «между любыми типами встреч») колонка-скаляр не нужна. [док: [8.17.10](https://www.postgresql.org/docs/17/rangetypes.html#RANGETYPES-CONSTRAINT)] **[опыт]**: на чистой БД без `CREATE EXTENSION` ограничение `EXCLUDE USING gist (tstzrange(start_at, end_at) WITH &&)` создаётся и работает (встроенный `range_ops` для GiST).
- Если расширение всё же понадобится: `btree_gist` — «trusted» модуль, ставится не-суперпользователем с правом `CREATE` на БД. [док: [F.8 btree_gist](https://www.postgresql.org/docs/17/btree-gist.html)] В образе `postgres:17` (contrib входит в официальный образ) **[опыт]** `CREATE EXTENSION IF NOT EXISTS btree_gist` повторно выполняется без ошибки (NOTICE «already exists, skipping»).
- Границы диапазона: конструктор `tstzrange(a, b)` по умолчанию `[a, b)`, поэтому смежные интервалы (`09:00–09:30` и `09:30–10:00`) не конфликтуют, а `09:15–09:45` конфликтует. **[опыт]** Совпадает с правилом из решения «Модель слотов» (`[start, end)`).
- Хранить можно две обычные колонки `start_at`/`end_at timestamptz`, диапазон — в выражении ограничения. Это удобно Spring Data JDBC (нет нативного маппинга range-типов) **[опыт]**: выражение `tstzrange(start_at, end_at)` в `EXCLUDE` принимается.
- Ограничение не откладываемое по умолчанию (`NOT DEFERRABLE`) — проверяется сразу после каждой команды. [док: [CREATE TABLE — DEFERRABLE](https://www.postgresql.org/docs/17/sql-createtable.html)]

### Поведение при конкуренции **[опыт]**

Две сессии (READ COMMITTED, значение по умолчанию), без явных блокировок:

1. T1: `BEGIN; INSERT [09:00,09:30); pg_sleep(3); COMMIT`.
2. T2 через 1 с: `INSERT [09:15,09:45)`.

T2 заблокировался ~2 с до коммита T1, затем получил `ERROR: conflicting key value violates exclusion constraint "booking_no_overlap"`, SQLSTATE `23P01`; в таблице осталась 1 строка. Т.е. гонка закрывается индексом, никакой «проверки перед вставкой» в приложении не требуется.

### Код ошибки

SQLSTATE `23P01` = `exclusion_violation` (класс 23, Integrity Constraint Violation). [док: [Appendix A](https://www.postgresql.org/docs/17/errcodes-appendix.html)] Сообщение содержит `SCHEMA NAME`, `TABLE NAME`, `CONSTRAINT NAME` (доступны через `PSQLException.serverErrorMessage.constraint`). **[опыт]**

## 2. Как поймать нарушение в Spring Data JDBC

Репозитории Spring Data JDBC транслируют `SQLException` через `SQLErrorCodeSQLExceptionTranslator`. Для PostgreSQL в `sql-error-codes.xml` стоит `useSqlStateForTranslation=true`; `duplicateKeyCodes` = `21000,23505`, `dataIntegrityViolationCodes` = `23000,23502,23503,23514` (`23P01` в списках нет). [источник: `org/springframework/jdbc/support/sql-error-codes.xml` в `spring-jdbc-7.1.0.jar`]

**[опыт]** Результат трансляции `SQLException(…, "23P01")` через `SQLErrorCodeSQLExceptionTranslator("PostgreSQL")` и `SQLStateSQLExceptionTranslator` (spring-jdbc 7.1.0):

| SQLSTATE | Spring-исключение |
|---|---|
| `23P01` (exclusion_violation) | `DataIntegrityViolationException` (**не** `DuplicateKeyException`) |
| `40001` (serialization_failure) | `CannotAcquireLockException` |

Следствия:

- `DataIntegrityViolationException` общее для NOT NULL/FK/CHECK/EXCLUDE, поэтому ловить надо с проверкой причины: `(e.cause as? SQLException)?.sqlState == "23P01"` (при желании — ещё и имя ограничения `booking_no_overlap`). Иначе под 409 уйдёт любое нарушение целостности вместо 500/400.
- Ошибка возникает при `INSERT` (в `save`), а не в момент коммита, т.к. ограничение не deferrable. Если `save` внутри `@Transactional`, транзакция после ошибки уже помечена на откат — перехватывать нужно на границе транзакции (сервис/контроллер) и там мапить в 409.

## 3. Альтернативы в приложении

### 3.1. Advisory lock

PostgreSQL даёт блокировки с прикладным смыслом; сервер их не навязывает — «it is up to the application to use them correctly». Бывают сессионные и транзакционные (`pg_advisory_xact_lock` освобождается в конце транзакции). Транзакционные удобнее для коротких операций. [док: [13.3.5 Advisory Locks](https://www.postgresql.org/docs/17/explicit-locking.html#ADVISORY-LOCKS)]

Схема: в транзакции `pg_advisory_xact_lock(<константа>)` → `SELECT` пересечений → `INSERT`. Гарантия держится только пока **все** пути записи берут тот же замок; БД сама ничего не проверяет (ручная правка, второй сервис, забытый путь — дыра). Плюс сериализация всех бронирований по одному замку (для одного владельца и маленькой нагрузки не проблема). Нарушение выражается в приложении (проверка вернула конфликт), а не исключением БД.

### 3.2. `SELECT … FOR UPDATE`

Блокирует только существующие строки; для проверки «не существует пересекающейся строки» блокировать нечего (фантомы). Блокировать пришлось бы «родительскую» строку (например, единственного владельца) — по сути тот же advisory lock с хранением в таблице. [док: [13.3 Explicit Locking](https://www.postgresql.org/docs/17/explicit-locking.html)]

### 3.3. SERIALIZABLE

Serializable в PostgreSQL ловит аномалии предикатными блокировками (`SIReadLock`), без блокирования; конфликт даёт SQLSTATE `40001`, и приложение **обязано** повторять транзакцию («applications using this level must be prepared to retry»). [док: [13.2 Transaction Isolation](https://www.postgresql.org/docs/17/transaction-iso.html)] **[опыт]**: две SERIALIZABLE-транзакции «SELECT пересечений → INSERT» без ограничения: первая закоммитилась, вторая получила `could not serialize access due to read/write dependencies among transactions`, HINT «might succeed if retried». Проверка работает, но: нужен retry-цикл (`CannotAcquireLockException` → повтор → тогда уже честный 409 из SELECT), изоляция настраивается на транзакцию, а ложные срабатывания возможны (в доке: увеличение числа serialization failures при укрупнении predicate lock). Защиты на уровне данных нет.

### Сравнение

| Критерий | EXCLUDE | Advisory lock | SERIALIZABLE |
|---|---|---|---|
| Гарантия на уровне БД | да | нет (по дисциплине кода) | нет (по дисциплине кода) |
| Код в приложении | поймать `23P01` | замок + SELECT + INSERT | SELECT + INSERT + retry на `40001` |
| Модель сбоя | `DataIntegrityViolationException` | своя проверка | `CannotAcquireLockException`, retry |
| Блокировка | вторая вставка ждёт коммита первой | все брони сериализуются | без блокировок, откаты |
| Расширения | не нужны (для нашей схемы) | не нужны | не нужны |

## 4. Инициализация без Flyway/Liquibase

- В проекте `spring.sql.init.mode: always` (`backend/src/main/resources/application.yaml`), скрипт запускается при **каждом** старте, значит DDL должен быть идемпотентным: `CREATE EXTENSION IF NOT EXISTS …`, `CREATE TABLE IF NOT EXISTS …` (ограничение EXCLUDE можно объявить внутри `CREATE TABLE`). **[опыт]** `CREATE EXTENSION IF NOT EXISTS` идемпотентно; `CREATE TABLE IF NOT EXISTS` с inline-`EXCLUDE` стандартен.
- Flyway/Liquibase подключаются стартером Spring Boot и запускаются при старте; для Liquibase в доке прямо сказано, что нельзя использовать два разных способа инициализации БД (например Liquibase в приложении, а в тестах другой). [док: [How-to: Database Initialization](https://docs.spring.io/spring-boot/how-to/data-initialization.html)] Для текущего объёма схемы (одна-две таблицы) скрипта достаточно, но изменения схемы потом придётся делать вручную — это отдельный вопрос карты («Схема БД и инициализация»).
- Файл для скрипта по умолчанию — `schema.sql` в `src/main/resources` (конвенция Spring Boot; в этом исследовании не перепроверялась по первичной документации — страница features/sql недоступна, 404).

## 5. Тестирование

- **H2 не годится для проверки ограничения**: в `backend/src/test/resources/application.yaml` стоит H2 в режиме `MODE=PostgreSQL`, `sql.init.mode: never`, диалект `h2`. H2 не поддерживает `EXCLUDE USING gist` и range-типы (`tstzrange`) — по нашей схеме ограничение там создать нельзя (не проверялось на H2 запуском; основано на отсутствии этих возможностей в режиме совместимости).
- Для теста конкурентности нужна **реальная PostgreSQL**. Варианты:
  1. **Тот же `postgres:17` из CI/Makefile.** В `.github/workflows/check.yml` уже есть `services: postgres: postgres:17` (БД `calendar_test`) и env `SPRING_DATASOURCE_*` для шага `mvn test`; локально — `make db-start`. Без новых зависимостей.
  2. **Testcontainers** (`org.testcontainers:postgresql`, в `~/.m2` артефакты есть, в `pom.xml` проекта — нет). Поддерживается Spring Boot (`@ServiceConnection`), поднимает контейнер сам, требует Docker локально и на CI. [док: [Spring Boot — Testcontainers](https://docs.spring.io/spring-boot/reference/testing/testcontainers.html), [Testcontainers — Postgres module](https://java.testcontainers.org/modules/databases/postgres/)]
- **Замечание про CI (не проверено)**: тестовый `application.yaml` явно задаёт `driver-class-name: org.h2.Driver` и `dialect: h2`; env `SPRING_DATASOURCE_URL` из CI переопределяет только URL. Сочетание «URL PostgreSQL + драйвер H2» похоже на несогласованность — стоит проверить, пока тесты на БД не написаны. Решение о способе (1 или 2) — в тикете решения.
- Конкурентный тест: N потоков одновременно `POST` одного и того же слота → ровно один 201, остальные 409, одна строка в таблице. Для случая «нарушение 23P01 → 409» достаточно и последовательного дубля (ограничение сработает без гонки), гонку воспроизводит пул потоков + `CountDownLatch`. Время подменяется `Clock` (как в согласованных швах).

## 6. Открытые детали для тикета-решения

- Имя ограничения/колонок и где лежит DDL (`schema.sql`).
- Как отличать `23P01` от других `DataIntegrityViolationException` (по SQLState и/или имени ограничения).
- Тестовая БД: Postgres из CI/Makefile vs Testcontainers; что делать с H2 и текущим `SmokeTest`.
- Нужен ли ADR (решение выбирает механизм защиты данных, меняется дорого — но схема на ограничении и так задокументируется в спеке).
