# Task 008 attachment

> [!TIP]
> # Task 008 — Identity & Authentication
>
> ## Objective
>
> Implement secure buyer registration, login, logout and persistent server-side authentication according to the previously approved Identity & Authentication design.
>
> Tasks 001–007 are accepted. Preserve all existing functionality and user changes.
>
> ## 1. Existing specifications
>
> Read AGENTS.md, ENGINEERING_STANDARDS.md, ARCHITECTURE.md, API.md, DATABASE.md, DESIGN_SYSTEM.md and REQUIREMENTS.md.
>
> Use Sections 7, 8 and 17.4 of DOMAIN_DESIGN_ROADMAP.md as the authoritative authentication specification.
>
> Reuse the existing users and sessions tables from migration 004.
>
> All previously approved engineering principles, architecture boundaries, naming conventions, semantic constants, dedicated type files, localization and the 150-line limit remain mandatory.
>
> Keep the implementation focused, readable and proportionate. Do not introduce speculative abstractions or unrelated refactoring.
>
> ## 2. Backend authentication
>
> Extend the existing Go modular monolith with an Identity/Auth module.
>
> Implement:
>
> - POST `/api/v1/auth/register`
> - POST `/api/v1/auth/login`
> - POST `/api/v1/auth/logout`
> - GET `/api/v1/auth/me`
>
> Use explicit dependency injection, narrow interfaces where justified, sqlc queries and existing transaction infrastructure.
>
> Implement the approved credential policy:
>
> - Canonical ASCII email identity, trimmed and lowercased, maximum 254 characters.
> - Display name up to 100 characters, allowing normal Unicode names.
> - Passwords of 15–128 characters, preserving Unicode and whitespace without trimming, normalization or truncation.
> - Argon2id with random salt and encoded hash parameters. Use the approved baseline of 19 MiB memory, two iterations and parallelism 1, subject to benchmarking.
> - Use the maintained Go `golang.org/x/crypto/argon2` implementation rather than custom cryptography.
> - Atomic registration and initial session creation.
> - Database-enforced email uniqueness.
> - Generic login failures and dummy password verification for unknown accounts.
> - Bounded IP/account rate limiting and concurrent password-hashing limits.
>
> Reject malformed, oversized, unexpected, duplicate and ambiguous JSON fields.
>
> ## 3. Sessions and security
>
> Implement the agreed opaque server-side session mechanism:
>
> - Generate 32 random bytes with crypto/rand.
> - Encode tokens using URL-safe Base64.
> - Store only SHA-256 token digests.
> - Seven-day absolute expiration.
> - Fresh session on successful login.
> - Revoke the previous session for the current browser when applicable.
> - Logout revokes only the current session.
> - Reject expired, revoked and inactive-account sessions.
>
> Production cookie:
>
> `__Host-session; HttpOnly; Secure; SameSite=Lax; Path=/`
>
> Use no Domain attribute and align cookie expiration with server expiration.
>
> Provide an explicitly separate local HTTP development configuration.
>
> Implement the previously approved CSRF design:
>
> - Strict trusted Origin validation for unsafe requests, including registration and login.
> - Stable session-bound CSRF token derived using HMAC-SHA256 with a separate configured secret and purpose separation.
> - Store its digest in the existing sessions table.
> - Return the CSRF token through register, login and auth/me responses.
> - Require X-CSRF-Token for authenticated mutations.
> - Use constant-time digest comparison.
> - Preserve reload and multi-tab CSRF recovery.
>
> Use no-store for authentication responses.
>
> Never log passwords, hashes, session tokens or CSRF tokens.
>
> Keep secrets outside source control and fail closed when production security configuration is missing.
>
> Implement reusable authentication and CSRF middleware for future cart and checkout endpoints. Derive authenticated identity exclusively from the validated session.
>
> Extend database runtime grants narrowly for required identity operations. Preserve existing restrictions on unrelated sensitive data, DDL and unauthorized writes.
>
> Do not rewrite migrations 001–010 or reset existing databases.
>
> ## 4. Frontend
>
> Implement responsive login and registration pages using the existing AuthLayout design, shared UI components and localization.
>
> Registration fields:
>
> - Display name.
> - Email.
> - Password.
> - Confirm password (frontend-only confirmation).
>
> Include password visibility controls, accessible labels, validation feedback, submission states and safe error handling.
>
> Use the existing TanStack Query client with one canonical auth/me query.
>
> Distinguish loading, authenticated, unauthenticated and network-error states.
>
> Do not store session credentials in browser storage or introduce a separate global authentication store.
>
> Handle authentication transitions, obsolete in-flight requests and account-scoped cache cleanup safely.
>
> Provide authenticated account controls and logout. Preserve safe internal navigation and reject open redirect destinations.
>
> Do not implement cart merge or order history yet.
>
> ## 5. Header refinement
>
> Apply to desktop and mobile layouts:
>
> - Move Cart before Account.
> - Keep Account as the rightmost header control.
> - Replace the existing CSS-drawn cart icon with a recognizable, clean SVG shopping-cart icon.
> - Match the existing icon dimensions, stroke weight, alignment and semantic colors.
> - Preserve accessible labels and mobile touch targets.
> - Enable the Account authentication workflow.
> - Keep Cart disabled until Task 009.
> - Update outdated unavailable-control messages.
>
> Do not add an icon library solely for this change.
>
> ## 6. Verification and delivery
>
> Test registration, concurrent duplicate registration, password preservation, login, inactive users, session expiration, revocation, independent sessions, logout, CSRF, trusted Origin enforcement, rate limiting, malformed requests and restricted database permissions.
>
> Verify refresh, multi-tab session recovery, authentication errors, network failures, account switching and responsive authentication forms.
>
> Run all applicable Go, PostgreSQL, race and six frontend quality checks.
>
> Perform live browser verification against the real backend and PostgreSQL.
>
> Update OpenAPI, error-code contracts, relevant documentation, IMPLEMENTATION_REPORT.md and the available native AI transcript.
>
> Document required environment variables, runtime-grant updates and limitations.
>
> ## Out of scope
>
> JWT, OAuth, MFA, email verification, password recovery, RBAC, seller accounts, profile management, cart, checkout and additional infrastructure.
>
> Do not create Git commits.
>
> Stop after Task 008 for independent review.
