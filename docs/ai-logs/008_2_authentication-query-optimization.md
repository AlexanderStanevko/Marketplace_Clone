# Task 008.2 — Authentication Query Optimization

Source: native Codex session archive. User and assistant message text is reproduced in chronological order.

<!-- native-message:7246 -->

## User

> [!TIP]
> <external_ide_context># Context from my IDE setup:
>
> ## Active file: backend/.env
>
> ## Open tabs:
> - .env: backend/.env
> - .env.example: backend/.env.example
> - .env.example: .env.example
> - .env: .env
> - session-api.ts: frontend/src/entities/session/session-api.ts
> </external_ide_context>

<!-- native-message:7247 -->

## User

> [!TIP]
> # Task 008.2 — Authentication Query Optimization
>
> Optimize the existing authentication query lifecycle without changing the authentication protocol or introducing additional state management.
>
> ## Problem
>
> The canonical sessionQuery in `frontend/src/entities/session/session-api.ts` has no explicit staleTime.
>
>
>
> Consequently, authenticated and unauthenticated results become stale immediately, causing unnecessary GET `/auth/me` requests when switching between MarketplaceLayout, Login and Registration.
>
>
>
> The user reproduced this after logout: opening Login and then Registration produced repeated 401 responses despite the existing cached signed-out state.
>
> ## Required changes
>
> Define a dedicated session query policy in the existing `session-policy.ts`:
>
> - staleTime: 30 seconds.
> - gcTime: 10 minutes.
> - retry: false.
> - Preserve stale-aware mount, focus and reconnect revalidation.
> - Do not introduce periodic polling.
>
> Reuse this policy in the canonical sessionQuery.
>
>
>
> Preserve null as a successful cached unauthenticated state when the API returns AUTHENTICATION_REQUIRED.
>
>
>
> Do not change the existing HTTP 401 contract.
>
>
>
> Successful registration, login and logout must update the canonical cache directly without redundant session requests.
>
>
>
> Preserve cancellation of obsolete session reads, account-scoped cache cleanup and recovery after uncertain authentication mutations.
>
>
>
> Verify cross-tab logout, login and account switching with the new freshness policy. If immediate synchronization is necessary, prefer a minimal native BroadcastChannel notification containing no credentials, user data or CSRF tokens. The receiving tab must obtain authoritative session information from the server.
>
>
>
> Do not weaken backend authentication, CSRF, Origin validation or authorization checks.
>
> ## Verification
>
> Add regression tests and extend the existing browser verification to count actual `/auth/me` requests:
>
> - Cold application load: one successful session-check response.
> - Full reload: one session-check response.
> - Ordinary route transitions with fresh cached session data: zero additional requests.
> - Logout → Login → Registration → Login with fresh cached null: zero additional requests.
> - Successful registration, login and logout: zero unnecessary follow-up requests.
> - Expired or revoked session: correctly detected on revalidation.
> - Network failure: must not be interpreted as logout.
> - Cross-tab identity changes: correctly reconciled.
> - Obsolete in-flight requests: must not overwrite newer identity state.
>
> Verify production-build behavior separately from development StrictMode cancellation behavior.
>
>
>
> Run all six frontend quality checks.
>
>
>
> Update the implementation report and preserve the available AI transcript.
>
>
>
> Do not modify backend functionality, migrations, API contracts or dependencies. Keep the implementation minimal and follow all existing engineering standards.
>

<!-- native-message:7250 -->

## Assistant · progress

> [!IMPORTANT]
> I’ll inspect the session query and browser checks, then add the freshness policy and verify request counts in both production and development builds.

<!-- native-message:7325 -->

## Assistant · progress

> [!IMPORTANT]
> The session query now reuses fresh signed-out data across auth routes. I added a same-origin notification so other tabs recheck with the server after a successful auth change. The tab that made the change updates its cache directly.

<!-- native-message:7487 -->

## Assistant

> [!IMPORTANT]
> Task 008.2 is complete. Signed-in and signed-out session results now stay fresh for 30 seconds and remain cached for 10 minutes when inactive. The HTTP 401 contract is unchanged. Mount, focus and reconnect revalidate stale data, with retries and polling disabled.
>
> Registration, login and logout update the initiating tab’s cache directly. Other tabs receive a notification containing no account data or credentials and recheck the session with the server.
>
> All six frontend quality checks passed, including 55 tests. Separate production and StrictMode development runs in Chromium confirmed one `/auth/me` response on cold load and reload, zero extra requests during fresh navigation and after successful local auth mutations, and one recheck in receiving tabs. Both runs verified cancellation of an obsolete response, detection of a revoked session, and recovery from a network failure.
>
> [Implementation report](D:/Projects/Internship/Marketplace_Eneba/docs/IMPLEMENTATION_REPORT.md#task-0082--authentication-query-optimization-2026-12-08) · [AI transcript](D:/Projects/Internship/Marketplace_Eneba/docs/ai-logs/008_2_authentication-query-optimization.md)
