# Eneba-style marketplace

**Status:** PostgreSQL-backed homepage, searchable catalog and product details with seller selection. Pixel Relay serves product variants on `/products` and their public details on `/products/:slug`. Both apps still start independently.

## Local startup

Use Node.js 24.15+ on the Node 24 release line (or Node 26+), npm, Go 1.26+ and Docker Compose.

1. In `backend/`, run `go run ./cmd/server`. By default, the API listens on `http://127.0.0.1:8080`. Set `DATABASE_URL` to enable the PostgreSQL pool.
2. In `frontend/`, run `npm ci` and `npm run dev`. Open `http://127.0.0.1:5173`. Vite forwards requests under `/api` to the Go server.
3. For PostgreSQL, copy the root `.env.example` to `.env` and set `POSTGRES_USER` and `POSTGRES_PASSWORD` to local Compose administrator values. From the repository root, run `docker compose up -d --wait` and `docker compose ps`. Use `docker compose stop` to stop the service and keep its volume.

Apply migrations explicitly, through `010_catalog_search_projections.sql`, before using the database. Reapply the documented grants to the runtime login for product details and use its URL for `DATABASE_URL`. Task 007 needs no additional migration or reseed. The verification CLI starts its own disposable databases. See the [frontend commands](frontend/README.md), [backend and database commands](backend/README.md), and [engineering report](docs/IMPLEMENTATION_REPORT.md).

Read in this order:

1. [Requirements](docs/REQUIREMENTS.md) — assignment scope and acceptance criteria.
2. [Design system](docs/DESIGN_SYSTEM.md) and [audit evidence](docs/VISUAL_AUDIT.md) — observed reference styles, design choices and outstanding checks.
3. [Domain design roadmap](docs/DOMAIN_DESIGN_ROADMAP.md), [architecture](docs/ARCHITECTURE.md), [database](docs/DATABASE.md), [API](docs/API.md) — implementation contracts.
4. [Testing](docs/TESTING.md), [roadmap](docs/ROADMAP.md), [decisions](docs/DECISIONS.md).
5. [Engineering standards](docs/ENGINEERING_STANDARDS.md) — review rules, Go adaptations, Oxc tooling, import/type ownership, localization, error contracts, React performance and file budgets.
6. [AGENTS.md](AGENTS.md) — mandatory working conventions for coding agents.

`frontend/src/shared/styles/` contains the original native CSS starter tokens. The React app imports `@/shared/styles/index.css` at its application boundary.

When preparing the assignment submission, extend this README with the demo URL, screenshots, trade-offs and verified end-to-end results.

This is an unofficial educational marketplace with simulated payments and synthetic digital keys. Do not collect real payment details, imply affiliation, or distribute assets without permission. The original assignment and audit archives remain outside the public repository. Keep the full AI conversation record separately until reviewed for secrets; include the original conversation link or complete eligible transcript in the submission.
