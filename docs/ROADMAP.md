# Seven-day delivery roadmap

Day numbers are relative to assignment receipt; confirm the actual submission deadline. The audit/planning work is already in progress. Start with a running vertical slice, not a week of infrastructure work. Limit optional refactors and reserve Day 7 for delivery.

Tasks 001 and 002 established the project and domain design. Tasks 003, 003.1 and 003.2 established and verified the data foundation and tooling. Task 004 delivers the responsive marketplace shell and shared UI primitives. Task 005 implements the first backend-driven catalog and homepage slice. Task 006 adds global fuzzy search, suggestions, combinable filters and sorting with URL-based state. Task 007 delivers product details, published variant navigation and seller offer selection. Task 008 adds buyer authentication and session protection. Task 009 implements guest and account carts and retry-safe merge. Task 010 implements signed checkout, simulated payment, atomic allocation, order history and protected key retrieval. Task 010 is ready for independent review. [Domain implementation roadmap](DOMAIN_DESIGN_ROADMAP.md#14-implementation-roadmap-after-design-approval)

| Day | Main work | Exit gate |
|---|---|---|
| 1 | Review spec, initialize monorepo and Git; set up Vite + Go + PostgreSQL; migrations, local Oxc checks, alias setup, i18n/error contracts, shared QueryClient, import CSS; check free-tier persistent DB and public deployment | Clean clone runs; local startup verified; public hello page/API; AI logs preserved |
| 2 | Seed products/offers/keys; catalog API, filtering/pagination, fuzzy search and homepage providers | Seeded data served via API, query integration tests pass |
| 3 | UI primitives, layout, homepage, catalog, debounced search, desktop/mobile | Browser can browse/search backend-driven products; visual smoke |
| 4 | Product detail + offers, auth/session, guest cart + merge | Select seller, register/login, cart preserved; auth tests |
| 5 | Quote, simulated checkout, transactional inventory, orders and history | Purchase followed by protected key retrieval; decline, race, idempotency and ownership tests |
| 6 | Integration/E2E, responsiveness, accessibility, network/render review, localization and error parity, deployment polish, code review | Local checks/build and core E2E green; public full-flow verified |
| 7 | README, submission links, full AI logs, final smoke and buffer | GitHub URL + public URL + complete history/link ready to email |

## Work order / priorities

P0: all assignment areas, working demo, backend-driven homepage, robust key allocation and authentication, deliverables. P1: visual fidelity, search quality, accessibility, broader test coverage. P2: optional embellishments (recommendations, animations, extra filters). Drop P2 first when behind; never drop required deliverables. Do not add social auth, actual payment, seller portal or infrastructure not needed for P0. If `pg_trgm` unsupported on host, choose supported DB/provider or document a bounded Go fuzzy search fallback and tests; no Elasticsearch.

## First implementation ticket

- Confirm Go, Node, Git and Docker availability, free-tier constraints and deadline; choose compatible pinned versions.
- Initialize root Git repository and folders; create ignore rules for secrets, node_modules, binaries and private audit/log exports.
- Scaffold React TS/Vite and the Go HTTP server; configure the same-origin dev proxy and Compose PostgreSQL; add smoke checks, Oxc configs and alias resolution. Set up typed locale resources and central public error mapping before feature implementation.
- Import starter CSS, implement Container/Button/Input only as needed; test one page.
- Record design decisions, commands and full AI transcript. Do not claim a public deployment until verified.
