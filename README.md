# chrispycodes-sandbox 🚀

A full-stack, polyglot microservices observability sandbox designed for exploring **New Relic APM**, **Browser Real User Monitoring (RUM)**, **Distributed Tracing (W3C TraceContext)**, **Apollo GraphQL instrumentation**, and custom telemetry attributes.

---

## 🏗 System Architecture

```
                                  +---------------------------------------+
                                  |     New Relic Observability Cloud     |
                                  |  (APM, Browser RUM, Logs, Tracing)    |
                                  +-------------------+-------------------+
                                                      ^
                                                      | Telemetry Ingestion
      +-----------------------------------------------+-----------------------------------------------+
      |                                               |                                               |
      v                                               v                                               v
+------------------------+      W3C Trace       +--------------------------+    W3C Trace       +--------------------------+
|       Frontend         | -------------------> |    services/auth-service | -----------------> | services/checkout-service|
|  Next.js (App Router)  |   (traceparent)      |    Node.js Express +     |   (traceparent)    |      Python FastAPI      |
|  Tailwind + TypeScript |                      |    Apollo GraphQL + NR   |                    |        New Relic APM     |
|  (New Relic Browser)   |                      +-------------+------------+                    +-------------+------------+
+------------------------+                                    |                                               |
         |                                                    v                                               v
         |                                              +-----------+                                   +------------+
         +--------------------------------------------> |   Redis   | <---------------------------------| PostgreSQL |
                                                        +-----------+                                   +------------+
```

---

## 📦 Services Overview

| Service | Stack | Port | Observability Features |
| :--- | :--- | :--- | :--- |
| **frontend** | Next.js 14+ (App Router, Tailwind CSS, TypeScript) | `3000` | New Relic Browser Agent (SPA RUM), W3C TraceContext propagation |
| **auth-service** | Node.js Express, Apollo Server, Redis, JWT | `3001` | `newrelic` Node agent, `@newrelic/apollo-server-plugin`, custom user attributes |
| **checkout-service** | Python FastAPI, Uvicorn, PostgreSQL, Redis | `8001` | `newrelic` Python agent, custom event recording (`OrderPlaced`), error triggers |
| **postgres** | PostgreSQL 16 Alpine | `5432` | Transactional database for orders and user records |
| **redis** | Redis 7 Alpine | `6379` | Session store and cache layer |

---

## ⚡ Quick Start

### 1. Prerequisites
- **Node.js** >= 18.x
- **Python** >= 3.10
- **Docker & Docker Compose** (optional for containerized run)
- **New Relic Account & License Key** (optional: services will run in mock mode without keys)

### 2. Environment Configuration
Copy the template `.env.example` to `.env`:
```bash
cp .env.example .env
```
Edit `.env` and add your `NEW_RELIC_LICENSE_KEY` and Browser Agent identifiers.

### 3. Running with Docker Compose (Recommended)
```bash
# Start all containers in background
make docker-up
# or: docker compose up -d

# View consolidated logs
make docker-logs
```

### 4. Running Locally without Docker
```bash
# Install all dependencies across services
make setup

# Run all services concurrently
make dev
```

---

## 🔍 Observability Capabilities Demonstrated

1. **Distributed Tracing Across Polyglot Services**:
   - The frontend automatically creates W3C `traceparent` and `tracestate` headers.
   - When requests flow `Frontend -> Auth Service -> Checkout Service`, New Relic correlates the spans into a single distributed trace waterfall.

2. **Node.js APM & Apollo GraphQL**:
   - `services/auth-service/src/index.js` requires `newrelic` at line 1.
   - Apollo Server uses `@newrelic/apollo-server-plugin` to capture field-level resolver timings and GraphQL operation names.
   - Custom session attributes (`userId`, `role`, `sessionId`) are bound using `newrelic.addCustomAttributes()`.

3. **Python FastAPI APM & Custom Events**:
   - Fast transactions instrumented with `newrelic.ini`.
   - Custom events recorded for business analytics via `newrelic.agent.record_custom_event('OrderPlaced', {...})`.
   - Deliberate error injection route (`POST /api/checkout/simulate-error`) to verify New Relic Error Inbox alerts.

4. **New Relic Browser Agent (SPA RUM)**:
   - Configured in `frontend/components/NewRelicBrowserSnippet.tsx` and mounted directly in `frontend/app/layout.tsx` for real-time Web Vitals, page load timings, and AJAX request correlation.

---

## 🛠 Available Makefile Commands

```bash
make help          # List all available targets
make setup         # Setup .env files and install all dependencies
make dev           # Start frontend, auth-service, and checkout-service concurrently
make docker-up     # Spin up full stack in Docker Compose
make docker-down   # Stop all Docker containers
make docker-logs   # Stream logs from all containers
make test          # Run health checks on active services
make clean         # Clean build outputs and dependencies
```
