# AGENTS.md

## Структура проекта

```
api/        — TypeSpec контракт (main.tsp → openapi.yaml)
backend/    — Kotlin + Spring Boot, Maven
frontend/   — React + TypeScript, Vite
Makefile    — все команды
docker-compose.yml
```

## Команды

```bash
make install          # установить все зависимости (включая git-хуки)
make hooks-install    # установить git-хуки отдельно
make api-build        # скомпилировать TypeSpec → openapi.yaml
make check            # все проверки: lint + typecheck + тесты (запускать перед коммитом)
make backend-test     # тесты бекенда
make frontend-test    # тесты фронтенда
make frontend-lint    # линтер фронтенда
make frontend-typecheck  # проверка типов фронтенда
make api-lint         # проверить форматирование TypeSpec
make backend-build    # собрать бэкенд без тестов
make backend-lint     # запустить detekt на бэкенде
make frontend-build   # собрать фронтенд
make db-start         # запустить только PostgreSQL в Docker
make db-stop          # остановить только PostgreSQL
make start            # запустить все сервисы
make stop             # остановить все сервисы
```

Бекенд: http://localhost:8080  
Фронтенд: http://localhost:5173

## Правила коммитов

Формат — Conventional Commits:

```
feat: добавить бронирование
fix: исправить проверку доступности слота
chore: обновить зависимости
docs: описать API в README
```

Типы: `feat`, `fix`, `chore`, `docs`, `refactor`, `test`, `ci`.

## API контракт

Контракт описывается в `api/main.tsp`. После изменений:

1. `make api-build` — генерирует `openapi.yaml`
2. `make frontend-install && cd frontend && npm run generate-client` — обновляет клиент в `frontend/src/api/generated/`

Серверные интерфейсы генерируются из `openapi.yaml` плагином `openapi-generator-maven-plugin` при сборке бекенда.

## Переменные окружения бекенда

| Переменная          | По умолчанию                        |
|---------------------|-------------------------------------|
| `DATASOURCE_URL`    | `jdbc:postgresql://localhost:5432/calendar` |
| `DATASOURCE_USERNAME` | `calendar`                        |
| `DATASOURCE_PASSWORD` | `calendar`                        |
