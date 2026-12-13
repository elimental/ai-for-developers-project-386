.PHONY: help install api-build api-lint backend-build backend-test backend-lint \
        frontend-install frontend-build frontend-test frontend-lint frontend-typecheck \
        e2e-install e2e check start stop hooks-install

MAVEN_FLAGS := -B

help:
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | \
	  awk 'BEGIN {FS = ":.*?## "}; {printf "  %-28s %s\n", $$1, $$2}'

# ── API (TypeSpec) ─────────────────────────────────────────────────────────────

api-install: ## Install TypeSpec dependencies
	cd api && npm install

api-build: api-install ## Compile TypeSpec → openapi.yaml
	cd api && npm run build

api-lint: api-install ## Check TypeSpec formatting
	cd api && npm run lint

# ── Backend ────────────────────────────────────────────────────────────────────

backend-build: ## Build backend (skips tests)
	cd backend && mvn $(MAVEN_FLAGS) package -DskipTests

backend-test: ## Run backend tests
	cd backend && mvn $(MAVEN_FLAGS) test

backend-lint: ## Run detekt on backend
	cd backend && mvn -B detekt:check

# ── Frontend ───────────────────────────────────────────────────────────────────

frontend-install: ## Install frontend dependencies
	cd frontend && npm install

frontend-build: frontend-install ## Build frontend
	cd frontend && npm run build

frontend-test: frontend-install ## Run frontend tests
	cd frontend && npm run test

frontend-lint: frontend-install ## Lint frontend
	cd frontend && npm run lint

frontend-typecheck: frontend-install ## Type-check frontend
	cd frontend && npm run typecheck

# ── E2E (Playwright) ───────────────────────────────────────────────────────────

e2e-install: ## Install e2e dependencies and the Chromium browser
	cd e2e && npm install && npx playwright install chromium

e2e: ## Run the browser e2e test on a throwaway docker compose stack (ports 5432, 8080, 5173 must be free)
	docker compose -p calendar-e2e up -d --build
	@status=0; \
	  ./e2e/wait-for-stack.sh && (cd e2e && npm test) || status=$$?; \
	  docker compose -p calendar-e2e down -v; \
	  exit $$status

# ── Combined ───────────────────────────────────────────────────────────────────

hooks-install: ## Install git hooks (symlinks from hooks/ into .git/hooks/)
	ln -sf ../../hooks/pre-commit .git/hooks/pre-commit
	ln -sf ../../hooks/commit-msg .git/hooks/commit-msg

install: api-install frontend-install hooks-install ## Install all dependencies

check: api-lint frontend-lint frontend-typecheck frontend-test backend-lint backend-test ## Run all checks (lint + typecheck + tests)

# ── Dev environment ────────────────────────────────────────────────────────────

start: ## Start DB + backend + frontend via Docker Compose
	docker compose up -d

stop: ## Stop all services
	docker compose down

db-start: ## Start only the DB
	docker compose up -d db

db-stop: ## Stop only the DB
	docker compose stop db
