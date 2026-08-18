# Auth Service (Node.js Express + Apollo GraphQL)

Provides authentication, JWT session lifecycle management, and user queries with New Relic APM telemetry.

## Features
- **New Relic Node.js Agent**: Instruments all incoming HTTP traffic, middleware execution, and database queries.
- **Apollo GraphQL Plugin**: Integrates `@newrelic/apollo-server-plugin` for field-level resolver tracing and operation metrics.
- **W3C Distributed Tracing**: Reads and propagates `traceparent` headers across microservices.
- **Session Cache**: Redis store with resilient in-memory fallback.

## Endpoints
- `POST /api/auth/login` - User authentication & JWT issuance
- `GET /api/auth/session` - Authenticated session validation
- `POST /api/auth/logout` - Session revocation
- `GET /health` - System health, Redis status & uptime
- `ALL /graphql` - Apollo GraphQL Sandbox & Schema (Queries: `me`, `users`; Mutations: `login`, `logout`)
