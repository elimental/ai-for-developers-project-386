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
make e2e-install      # поставить зависимости e2e и браузер Chromium (Playwright)
make e2e              # браузерный тест основного сценария на отдельном docker compose-стеке (порты 5432, 8080, 5173 должны быть свободны)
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

## Релизы

Релизы автоматизирует release-please (`.github/workflows/release-please.yml`): после мерджа в `main` он по Conventional Commits открывает и обновляет release-PR (версия по semver + `CHANGELOG.md`); мердж этого PR создаёт тег и GitHub Release. `feat` → minor, `fix` → patch, `feat!`/`BREAKING CHANGE` → major. Версия репозитория одна, хранится в `.release-please-manifest.json`.

## API контракт

Контракт описывается в `api/main.tsp`. После изменений:

1. `make api-build` — генерирует `openapi.yaml`
2. `make frontend-install && cd frontend && npm run generate-client` — обновляет клиент в `frontend/src/api/generated/` (клиент закоммичен: без него не собираются CI и Docker-образ фронтенда, после смены контракта обновляйте и коммитьте его)

Серверные интерфейсы генерируются из `openapi.yaml` плагином `openapi-generator-maven-plugin` при сборке бекенда.

## Agent skills

### Issue tracker

Issues live in GitHub Issues (`github.com/elimental/ai-for-developers-project-386`). See `docs/agents/issue-tracker.md`.

### Triage labels

Default five-label vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` at the repo root and `docs/adr/`. See `docs/agents/domain.md`.

## Переменные окружения бекенда

| Переменная          | По умолчанию                        |
|---------------------|-------------------------------------|
| `DATASOURCE_URL`    | `jdbc:postgresql://localhost:5432/calendar` |
| `DATASOURCE_USERNAME` | `calendar`                        |
| `DATASOURCE_PASSWORD` | `calendar`                        |
