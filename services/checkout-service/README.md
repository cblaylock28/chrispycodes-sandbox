# Checkout Service (Python FastAPI)

High-performance asynchronous checkout and order processing service instrumented with the **New Relic Python Agent**.

## Features
- **FastAPI & Uvicorn**: Fully async endpoints with automatic OpenAPI / Swagger documentation (`/docs`).
- **New Relic Python Agent**: Captures transaction traces, database/Redis spans, distributed trace propagation, and error tracking.
- **Custom Business Events**: Emits `OrderPlaced` custom events directly to New Relic Query Language (NRQL) for analytics.
- **Custom Attributes**: Enriches spans with `order.id`, `order.total`, `order.item_count`, and `user.id`.
- **Fault Injection & Error Inbox**: Dedicated route to trigger and verify simulated exceptions in New Relic.

## Endpoints
- `POST /api/checkout/orders` - Submit and process a new customer order
- `GET /api/checkout/orders/{order_id}` - Lookup specific order details
- `GET /api/checkout/orders` - List all recently processed orders
- `POST /api/checkout/simulate-error` - Trigger deliberate exception for Error Inbox verification
- `GET /health` - Service & agent health check
