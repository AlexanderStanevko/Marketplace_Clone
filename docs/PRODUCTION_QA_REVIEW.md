# Task 012 — Production QA review

## BUG-001 — Cart quantity edits

**Root cause.** The cart page used one mutation observer for every row and included its pending state in the shared disabled and checkout conditions. Its error copy used the same condition, so the appearance of an inventory conflict depended on a request being in flight. A guest reduction or removal also selected a new preview query key before that key had a confirmed projection, temporarily dropping the rendered cart.

**Fix.** Each row owns its pending and error state through the existing TanStack Query mutation. The shared Web Lock lets edits of different rows wait in order for a bounded period, and each pending row suppresses repeat submissions. Account writes continue to use authoritative, version-checked server results. A stock or limit rejection refreshes the committed cart, and the same reconciliation path continues to handle uncertain account writes. Guest changes that leave items in the cart obtain a validated preview before publishing the local snapshot. On preview failure the existing guest snapshot remains available for retry. Cross-tab guest refreshes can retain the previous projection for display while disabling actions that require the current selection. The summary uses confirmed data and shows its unavailable-items message only when a validated line is unavailable. Checkout still refreshes and validates the cart under the existing lock before quoting.

## BUG-002 — Registration CSRF failure

**Confirmed failure point.** The production log for `ATSR5VJM3MSEEPVYOTCT2A3VW2` records a 403 on `POST /api/v1/auth/register`. A separate credential-free Chromium probe posted `{}` from the actual deployment and received `403 CSRF_VALIDATION_FAILED`, request `3RQMVLLQNX4EC5QIVPHINBXVH6`. Chromium recorded the outgoing Origin as `https://pixel-relay-1b23.onrender.com`. This body cannot create a buyer and would return request validation 400 if it reached credential decoding. In this application the registration route can return that 403 only at the exact-Origin gate.

**Token and proxy trace.** The Axios client uses a relative same-origin API URL and has no authentication interceptor. Browser registration and login supply Origin. Successful registration and login issue the Secure, HttpOnly, SameSite=Lax `__Host-session` cookie and a CSRF token bound to the new session. `GET /auth/me` recovers the token for a valid session. Authenticated mutations send it in `X-CSRF-Token`. Login replaces the previous session from that browser, logout revokes it, and PostgreSQL excludes expired sessions. The server uses configured `AUTH_ORIGIN` for Origin validation. Render terminates TLS before forwarding HTTP, which the local production-mode proxy test reproduced. [Render networking](https://render.com/docs/web-services#connecting-from-the-public-internet)

**Confirmed root cause and resolution.** Render had an incorrect `AUTH_ORIGIN` value, causing the exact-Origin check to reject registration. The user corrected the setting to match the public origin, `https://pixel-relay-1b23.onrender.com`, and confirmed that production registration worked. The application adds a sanitized `csrf_rejection` reason to the request log for future diagnosis. The public error, exact comparison, credentials, cookie settings and same-origin policy retain their original semantics. [Operator instructions](DEPLOYMENT.md#registration-and-csrf-diagnostics)

## Changed files

| Area | Files |
|---|---|
| Cart mutation and query state | `frontend/src/features/cart/{account-edit,cart-operations,guest-operations,index,use-cart}.ts` |
| Cart page and localized feedback | `frontend/src/pages/cart/{CartPage.tsx,CartRow.tsx,CartRow.types.ts}`, `frontend/src/shared/i18n/locales/en/cart.ts` |
| CSRF diagnostics and transport regression | `backend/internal/modules/identity/transport/{middleware.go,csrf_test.go}`, `backend/internal/platform/httpserver/{errors.go,router.go}` |
| Browser fixture | `frontend/scripts/verify-production-qa-browser.mjs` |
| Review and delivery records | `docs/{DEPLOYMENT,TESTING,IMPLEMENTATION_REPORT,PRODUCTION_QA_REVIEW}.md`, Task 012 native transcript and index |

## Verification

- Frontend `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm run check:architecture`, `npm run test` and `npm run build` passed. Vitest passed 75 tests across 19 files. Vite emitted the existing bundle-size warning.
- Backend `gofmt`, `go run ./cmd/archcheck`, `go vet ./...`, `go vet -tags=integration ./...`, `go test -count=1 ./...` and `go build ./...` passed. The protected `go run ./cmd/dbverify verify --confirm-disposable --race --goose goose` run passed against PostgreSQL 18.7, including session expiry, cart inventory, ownership and checkout race checks.
- `docker build -t marketplace-task012:local .` and `node "$env:TEMP/marketplace-task012-docker-qa.mjs"` passed. The temporary runner started the image behind a local HTTPS proxy with `AUTH_MODE=production` and disposable PostgreSQL. Chromium verified pending row isolation, summary height, guest retry after a broken preview, rapid account edits, a real stock rejection, checkout blocking for a confirmed unavailable line, registration, login and logout. The transport and live tests verified missing, invalid and superseded tokens, foreign Origin rejection and safe request correlation. [Reproduction commands](TESTING.md#task-012-production-qa)
- Ran the existing `verify-auth-browser.mjs`, `verify-cart-browser.mjs` and `verify-checkout-browser.mjs` through `node "$env:TEMP/marketplace-task012-existing-cart.mjs"` using the rebuilt image, loopback HTTP in development auth mode and a separate disposable database. All passed, including session request counts, cross-tab reconciliation, lost merge replay, ambiguous PATCH and DELETE responses, and the complete checkout flow. The tests saved screenshots only in the temporary fixture directory.
- During verification, TypeScript rejected an explicit `undefined` placeholder option and the linter flagged serial awaits in the browser fixture. Conditional options and parallel, read-only rejections resolved those checks. The first HTTPS smoke run timed out because the fixture blocked its local proxy while launching Chromium. Running Chromium asynchronously resolved the timeout. The final checks all ran with these corrections.

## Limits

- A failed guest preview keeps the last confirmed quantity. Clear cart and removal of the final item can still complete when there are no remaining items to preview.
- Codex's hosted check was limited to the pre-fix empty-body probe. The user verified successful registration after correcting Render's configuration. All repository changes remain uncommitted, including the pre-existing Task 011.2 edits.
