# Pixel Relay

Pixel Relay is a digital marketplace web application. It supports product discovery, seller offers, buyer authentication, shopping carts, simulated checkout, and digital key delivery.

## Live Demo

[https://pixel-relay-1b23.onrender.com](https://pixel-relay-1b23.onrender.com)

The first request after a period of inactivity may take around a minute while the free Render service starts. [Render free-tier documentation](https://render.com/docs/free#spinning-down-on-idle)

## Features

- Backend-driven homepage with banners and product collections.
- Product catalogue with filters, sorting, pagination, and shareable URLs.
- Search with autocomplete, partial matches, and typo tolerance.
- Product details, variants, and competing seller offers with price and availability.
- Buyer registration and sign-in.
- Guest and account carts with quick add and automatic cart merge on sign-in.
- Simulated checkout with price and stock revalidation before purchase.
- Order history and access to purchased synthetic digital keys.

## Technology Stack

- The frontend uses React, TypeScript, Vite, React Router, TanStack Query, Axios, i18next, and CSS Modules.
- The backend uses Go with `net/http` and PostgreSQL with pgx, sqlc, and Goose.
- Verification uses Vitest, Oxlint, Oxfmt, Go tests, and Playwright with Chromium.
- Docker Compose runs local PostgreSQL. Render hosts the application and Neon hosts the deployed database.

## Architecture

The React frontend uses Feature-Sliced Design to separate route composition, user interactions, domain UI, and shared code. The Go backend is a modular monolith with a REST API under `/api/v1`.

PostgreSQL separates product variants, seller offers, and key inventory. Checkout revalidates the selected offers and records the order, simulated payment, and key allocation in one transaction. Order history preserves the details of each purchase.

On Render, Go serves the built frontend and API on the same origin. Vite proxies `/api` to Go in development, so the browser uses the same relative API paths in both environments.

## Local Development

Use Node.js 24.15+ on the Node 24 release line or Node.js 26+, npm, Go 1.26+, and Docker with the Compose plugin. Compose runs PostgreSQL 18 and provides `psql`. The commands below use Bash, including Git Bash on Windows.

Install Goose 3.26.0 for migrations and sqlc 1.31.1 for SQL verification. Add Go’s binary directory (`GOBIN` or `GOPATH/bin`) to `PATH`. [Goose installation guide](https://pressly.github.io/goose/installation/) · [sqlc installation guide](https://docs.sqlc.dev/en/v1.31.1/overview/install.html)

```bash
go install github.com/pressly/goose/v3/cmd/goose@v3.26.0
go install github.com/sqlc-dev/sqlc/cmd/sqlc@v1.31.1
```

On Windows, clone with `git clone --config core.autocrlf=false <repository-url>` to preserve the LF line endings checked by Oxfmt. Use LF in `backend/.env` so Bash can source it.

### Local startup

**1. Start PostgreSQL.** From the repository root, copy `.env.example` to `.env`. Set `POSTGRES_USER` to `marketplace_bootstrap` and set `POSTGRES_PASSWORD` to a new local password. Keep `POSTGRES_DB=marketplace` and `POSTGRES_PORT=5432`. For an isolated instance alongside another checkout, set a unique `COMPOSE_PROJECT_NAME` and an unused `POSTGRES_PORT` in the root `.env`. Use that port in both database URLs below.

```bash
cp .env.example .env
# Edit .env before starting Compose.
docker compose up -d --wait
docker compose exec postgres sh -c 'exec psql -X -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"'
```

**2. Create the local database and roles.** Enter the commands in `psql` one at a time. Set a different password for each role when prompted.

```sql
CREATE ROLE marketplace_dev_owner LOGIN NOINHERIT;
\password marketplace_dev_owner
CREATE ROLE marketplace_runtime LOGIN NOINHERIT;
\password marketplace_runtime
CREATE DATABASE marketplace_dev_local OWNER marketplace_dev_owner;
\q
```

**3. Configure the backend.** From the repository root, run `cp backend/.env.example backend/.env`. Add the settings below to `backend/.env`, replacing each value that starts with `REPLACE_`. Percent-encode passwords in PostgreSQL URLs. Generate the 32-character lowercase hex marker with `node -e "console.log(require('node:crypto').randomBytes(16).toString('hex'))"`. Run `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"` separately for each signing secret.

```dotenv
DEVELOPMENT_DATABASE_URL='postgresql://marketplace_dev_owner:REPLACE_OWNER_PASSWORD@127.0.0.1:5432/marketplace_dev_local?sslmode=disable'
DATABASE_URL='postgresql://marketplace_runtime:REPLACE_RUNTIME_PASSWORD@127.0.0.1:5432/marketplace_dev_local?sslmode=disable'
DEVELOPMENT_DATABASE_MARKER=REPLACE_MARKER
AUTH_MODE=development
AUTH_ORIGIN=http://127.0.0.1:5173
AUTH_CSRF_SECRET=REPLACE_CSRF_SECRET
CHECKOUT_QUOTE_SECRET=REPLACE_QUOTE_SECRET
```

**4. Enroll, migrate, and seed.** Run these commands from the repository root in a shell without inherited PostgreSQL connection variables such as `PGHOST` or `PGUSER`. The Go tooling reads the process environment, so source `backend/.env` explicitly. Run enrollment only once, while the database is empty. `migrate-up` applies the current migration set through `017_search_typo_tolerance.sql`.

```bash
(
  cd backend
  set -a
  . ./.env
  set +a
  go run ./cmd/dbverify enroll-development --confirm-development --database marketplace_dev_local
  MIGRATION_DATABASE_URL="$DEVELOPMENT_DATABASE_URL" go run ./cmd/dbverify migrate-up
  go run ./cmd/dbverify seed-development --confirm-development
)
docker compose exec -T postgres psql -X -v ON_ERROR_STOP=1 \
  -U marketplace_dev_owner -d marketplace_dev_local \
  -v target_database=marketplace_dev_local -v runtime_role=marketplace_runtime \
  -f - < backend/db/runtime_grants.sql
```

**5. Start the apps.** In one terminal, from the repository root, start the Go API at `http://127.0.0.1:8080`. Go does not automatically load `backend/.env`. Load it again in the server terminal and keep the seed credentials out of the server process.

```bash
cd backend
set -a
. ./.env
set +a
unset DEVELOPMENT_DATABASE_URL DEVELOPMENT_DATABASE_MARKER
go run ./cmd/server
```

In a second terminal, from the repository root, start Vite.

```bash
cd frontend
npm ci
npm run dev -- --strictPort
```

Open [http://127.0.0.1:5173](http://127.0.0.1:5173). If port 8080 is busy, set `HTTP_ADDR` in `backend/.env` and point `API_PROXY_TARGET` in `frontend/.env.local` to the new API URL. If port 5173 is busy, append `--port <port>` to the Vite command and set `AUTH_ORIGIN` to the new browser origin. Stop PostgreSQL with `docker compose stop` from the repository root to retain local data.

## Testing

**Frontend checks** from `frontend/`

```bash
npm run format:check
npm run lint
npm run typecheck
npm run check:architecture
npm test
npm run build
```

**Backend checks** from `backend/`

```bash
gofmt -l cmd internal
go vet ./...
go test ./...
go run ./cmd/archcheck
sqlc compile
go build ./...
```

**PostgreSQL integration and race tests** from `backend/`

```bash
go run ./cmd/dbverify verify --confirm-disposable
go run ./cmd/dbverify verify --confirm-disposable --race
```

The database verifier provisions its own disposable PostgreSQL instance. The race run uses a Linux Go container.

**Browser verification** uses standalone Playwright scripts and a disposable local database. From `frontend/`, run `npm run build` and then `npm run preview -- --host 127.0.0.1 --port 4173 --strictPort`. For tests that sign in, set `AUTH_ORIGIN=http://127.0.0.1:4173` in `backend/.env`, reload the file, and restart Go.

In another terminal, from `frontend/`, install Chromium and run the catalogue check. [More browser verification commands](docs/TESTING.md#task-006-catalog-search-verification)

```bash
browser_tools="$(mktemp -d)"
npm install --prefix "$browser_tools" playwright
node "$browser_tools/node_modules/playwright/cli.js" install chromium
node scripts/verify-catalog-browser.mjs http://127.0.0.1:4173 \
  "$browser_tools/node_modules/playwright/index.js"
```

## Design Decisions and Scope

- A modular monolith keeps deployment to one application service while separating catalog, identity, cart, and checkout code.
- PostgreSQL handles autocomplete and catalogue search with trigram matching and bounded word-level edit distance, using the same catalogue data as filtering and sorting.
- The application focuses on buyers. Seller offers and inventory come from seeded data. Seller administration, email verification, and password recovery are outside the implemented scope.
- Checkout simulates payment approval or decline and collects no payment details. The keys delivered after purchase are synthetic and cannot be redeemed.

## AI Usage

AI helped compare architecture options, implement features, review code, and diagnose bugs. Discussions, test results, and review findings informed decisions as the project evolved. [AI Conversation History](docs/ai-logs/README.md)

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [OpenAPI contract](contracts/openapi.yaml)
- [Database model](docs/DATABASE.md)
- [Design system](docs/DESIGN_SYSTEM.md)
- [Testing guide](docs/TESTING.md)
- [Render deployment setup](docs/DEPLOYMENT.md#create-the-render-web-service)
