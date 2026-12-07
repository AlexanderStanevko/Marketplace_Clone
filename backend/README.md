# Backend

Independent Go module for the marketplace REST API. Use Go 1.26 or later and run these commands from this directory.

| Command | Purpose |
|---|---|
| `go run ./cmd/server` | Start the API at `127.0.0.1:8080` by default |
| `gofmt -l cmd internal` | List Go files that need formatting |
| `go vet ./...` | Run native Go static analysis |
| `go test ./...` | Run unit tests for configuration, connection failures, shutdown and HTTP contracts |
| `go build ./...` | Compile all backend packages |
| `go run ./cmd/archcheck` | Check Go dependencies, source ownership, protocol conventions and the handwritten file budget |

The server reads `HTTP_ADDR` and `LOG_LEVEL` from the process environment. Defaults are documented in `.env.example`. The Go executable reads the process environment directly.

The server logs its listening address at startup. Unregistered routes return a JSON `NOT_FOUND` response. With `DATABASE_URL` unset the HTTP shell runs by itself. With it set, the process checks PostgreSQL connectivity before listening and closes the pool after HTTP drain. PostgreSQL runs separately through the [root Compose setup](../README.md#local-startup). Apply migrations, through migration 009, and apply runtime grants before using `GET /api/v1/homepage` and `GET /api/v1/products`. Both reads return a safe `SERVICE_UNAVAILABLE` response in shell mode. See the [API contract](../docs/API.md#implemented-marketplace-reads).

## Database tooling

Use PostgreSQL 18, Goose **3.26.0**, sqlc **1.31.1** and pgx **5.13.0**. Put the pinned tool binaries on PATH. The verification CLI uses Docker and the PostgreSQL image's psql. A host psql is optional for operator SQL. Commands run from `backend/`. A built CLI can also discover the module from the repository root or accept `--root <backend-directory>`.

| Command | Purpose |
|---|---|
| `goose -version`, `sqlc version` | Check pinned tools |
| `go run ./cmd/dbverify verify --confirm-disposable` | Fresh PostgreSQL 18, guards, migration rollback/reapply, seed/replay, audit, permissions, integration tests, EXPLAIN, drift and development restart verification |
| `go run ./cmd/dbverify verify --confirm-disposable --race` | Run verification with the full tagged Go race suite using `golang:1.26-bookworm` |
| `go run ./cmd/dbverify migrate-up` | Apply forward migrations using `MIGRATION_DATABASE_URL` |
| `go run ./cmd/dbverify enroll-development --confirm-development --database marketplace_dev_local` | Enroll a new, empty local database after read-only identity inspection |
| `go run ./cmd/dbverify seed-development --confirm-development` | Run insert-only fixtures and the integrity audit on an enrolled local development database |
| `go run ./cmd/dbverify schema-check` | Compare `SCHEMA_DATABASE_URL` read-only with a freshly migrated PostgreSQL 18 reference |
| `sqlc generate`, `sqlc compile` | Regenerate and validate typed access |

Use `--goose <executable>` when Goose is outside PATH. Workflows take explicit single-host PostgreSQL URLs with user, password, port and database. Percent-encode credentials. Use `sslmode=verify-full` with trusted TLS for remote hosts. Use `sslmode=disable` only with literal IPv4 loopback. Keep libpq connection variables unset and keep runtime, migration, seed and inspection URLs separate. The environment example uses placeholders. Load values through a protected environment configuration mechanism. The backend server and the CLI read process environment directly.

Verification gives each temporary PostgreSQL and Linux helper container a unique name and run label. It uses random loopback ports, non-owner runtime credentials and read-only mounts. The disposable guard validates the actual database, matching server-side marker, owner login and explicit session opt-in before writes or rollback. The CLI starts processes with bounded timeouts and cleans up only matching run-owned containers and anonymous volumes. Raw tool output and credentials are suppressed. Local administrators with Docker or process inspection access can inspect scoped process/container environments.

### Persistent local development

1. Start the [Compose service](../README.md#local-startup) for a dedicated local instance. Using its bootstrap administrator via a protected PostgreSQL session, create a separate owner and database. With psql, use `\password` to enter the owner password interactively.

   ```sql
   CREATE ROLE marketplace_dev_owner LOGIN NOINHERIT;
   \password marketplace_dev_owner
   CREATE DATABASE marketplace_dev_local OWNER marketplace_dev_owner;
   ```

2. Set `DEVELOPMENT_DATABASE_URL` to the new owner's loopback URL, and `DEVELOPMENT_DATABASE_MARKER` to a new 32-character lowercase hexadecimal identifier from a trusted random generator. Keep it with the local environment configuration. Run the enrollment command with the exact database name from step 1. This installs private authorization functions and a database identity comment. Legacy or already migrated databases require a separate reviewed provisioning decision.
3. Set `MIGRATION_DATABASE_URL` to the selected migration owner's URL for this database and run `migrate-up`. Run `seed-development --confirm-development` using the enrollment environment when demo rows are wanted. Set the application's separate `DATABASE_URL` and start the backend independently. Prefer the restricted login described below for runtime.
4. Stop or restart Compose normally to retain the volume. Re-run the development seed explicitly after a restart if needed. The seed audit runs before commit, and existing purchases and SOLD keys are preserved. Disposable rollback, performance fixtures and replay require the independent disposable authorization.

The deterministic seed clock is 2026-12-04 UTC. The recent completed order is dated 2026-11-30 and the older order 2026-10-30. Use the fixture clock for deterministic 30-day Best Sellers checks. Live time eventually excludes both. Artwork uses the original frontend placeholder.

### Schema drift

Give `SCHEMA_DATABASE_URL` an authorized read connection with access to PostgreSQL catalogs and `public.goose_db_version`. The checker reads a repeatable, read-only snapshot and compares object fingerprints and applied migration records. It compares extension versions separately and excludes data, grants, ownership and private guard schemas. A version match alone can still produce a drift failure. Review the differences and verify a restorable backup on an isolated copy before proposing a forward migration for retained data. Recreation requires explicit confirmation from the owner that the database is disposable.

The tagged suite uses a protected disposable target. `db/audit.sql` reports invariant labels and counts and can be run with an authorized read connection. Generated code lives in `internal/platform/database/dbgen`. Keep migrations and queries authoritative, regenerate the package, and map persistence types in adapters before exposing public DTOs.

## Runtime configuration and privileges

The Go process reads `DATABASE_URL`, `DATABASE_CONNECT_TIMEOUT` (default 5s), `DATABASE_QUERY_TIMEOUT` (3s), and `DATABASE_MAX_CONNS` (8). Timeouts range from 100ms to 60s and pool size from 1 to 64. PostgreSQL enforces statement, lock and idle-transaction time limits per connection. Callers propagate their own context deadlines for pool acquisition and use a bounded transaction context. The app logs a safe category on connection failure.

For role separation, create a dedicated, non-owner `LOGIN NOINHERIT` without memberships or elevated privileges and set its password through a protected credential flow. As migration owner, run `psql -X -v ON_ERROR_STOP=1 -v target_database=<expected-db> -v runtime_role=<login> -f db/runtime_grants.sql`. Use protected libpq settings for the connection and verify effective privileges after the additive grants. The verification fixture exercises the existing point reads and the public catalog and homepage queries as the restricted role. It denies credentials, raw keys, buyer orders, payments, writes and application DDL. Reapply the grants after upgrading an existing schema to 009. Migration 009 removes the historical sales function signature and creates the clock-bounded entry point. Local owner use is for development convenience. Deployments need an appropriately restricted login where hosting permits. Future writers receive only the privileges needed by their use cases.
