.PHONY: help setup dev build test clean docker-up docker-down docker-logs docker-build dev-frontend dev-auth dev-checkout install-all

SHELL := /bin/bash
.DEFAULT_GOAL := help

# Colors for terminal output
CYAN := \033[36m
GREEN := \033[32m
YELLOW := \033[33m
RESET := \033[0m

help: ## Show this help message
	@echo "chrispycodes-sandbox — Observability Sandbox Monorepo"
	@echo "Available commands:"
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "  $(CYAN)%-18s$(RESET) %s\n", $$1, $$2}'

setup: ## Copy environment templates and install all dependencies
	@echo "$(YELLOW)Setting up chrispycodes-sandbox...$(RESET)"
	@test -f .env || cp .env.example .env
	@test -f frontend/.env || cp frontend/.env.example frontend/.env
	@test -f services/auth-service/.env || cp services/auth-service/.env.example services/auth-service/.env
	@test -f services/checkout-service/.env || cp services/checkout-service/.env.example services/checkout-service/.env
	@$(MAKE) install-all
	@echo "$(GREEN)Setup complete! Edit .env with your NEW_RELIC_LICENSE_KEY.$(RESET)"

install-all: ## Install dependencies across root, frontend, and backend services
	@echo "$(YELLOW)Installing root dependencies...$(RESET)"
	@npm install
	@echo "$(YELLOW)Installing frontend dependencies...$(RESET)"
	@npm --prefix frontend install
	@echo "$(YELLOW)Installing auth-service dependencies...$(RESET)"
	@npm --prefix services/auth-service install
	@echo "$(YELLOW)Installing checkout-service dependencies (Python)...$(RESET)"
	@pip install -r services/checkout-service/requirements.txt || echo "Python requirements skipped (run in active venv)"
	@echo "$(GREEN)All dependencies installed.$(RESET)"

dev: ## Run all services concurrently in local development mode
	@npm run dev

dev-frontend: ## Run Next.js frontend locally
	@npm --prefix frontend run dev

dev-auth: ## Run Node.js Auth service locally
	@npm --prefix services/auth-service run dev

dev-checkout: ## Run Python FastAPI Checkout service locally
	@cd services/checkout-service && uvicorn app.main:app --reload --port 8001

build: ## Build all services (frontend + docker-ready services)
	@npm run build

docker-up: ## Spin up full stack (Postgres, Redis, Auth, Checkout, Frontend) via Docker Compose
	@docker compose up -d
	@echo "$(GREEN)All services started via Docker Compose!$(RESET)"
	@echo "Frontend:         http://localhost:3000"
	@echo "Auth Service:     http://localhost:3001 (GraphQL: http://localhost:3001/graphql)"
	@echo "Checkout Service: http://localhost:8001 (Docs: http://localhost:8001/docs)"

docker-down: ## Stop all Docker Compose containers
	@docker compose down

docker-logs: ## Tail logs for all running Docker Compose containers
	@docker compose logs -f

docker-build: ## Rebuild all Docker containers without cache
	@docker compose build --no-cache

test: ## Run health check verification against running local services
	@echo "Testing Auth Service Health..."
	@curl -s http://localhost:3001/health || echo "Auth service not running"
	@echo "\nTesting Checkout Service Health..."
	@curl -s http://localhost:8001/health || echo "Checkout service not running"

clean: ## Clean build artifacts and node_modules
	@rm -rf node_modules frontend/.next frontend/node_modules services/auth-service/node_modules
	@find . -type d -name "__pycache__" -exec rm -rf {} +
	@echo "$(GREEN)Cleaned build outputs and dependencies.$(RESET)"
