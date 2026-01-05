.PHONY: up down build logs install test lint format clean help

help: ## Show this help message
	@echo "AI Tutor - Development Commands"
	@echo "================================"
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-20s\033[0m %s\n", $$1, $$2}'

up: ## Start all services with docker-compose
	docker compose up --build

down: ## Stop all services
	docker compose down

build: ## Build all services
	docker compose build

logs: ## Show logs from all services
	docker compose logs -f

install: ## Install dependencies locally (for IDE support)
	npm install
	cd apps/api && pip install -e .[dev]

test: ## Run tests
	cd apps/api && pytest
	# Frontend tests would go here once Jest is configured

lint: ## Run linters
	cd apps/api && ruff check .
	cd apps/web && npm run lint

format: ## Format code
	cd apps/api && black .
	cd apps/web && npm run format

clean: ## Clean up generated files and volumes
	docker compose down -v
	rm -rf apps/api/storage
	rm -rf apps/web/.next
	find . -type d -name __pycache__ -exec rm -rf {} +
	find . -type d -name node_modules -exec rm -rf {} +

