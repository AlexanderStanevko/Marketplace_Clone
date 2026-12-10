# Pixel Relay deployment

## Seed the Neon demo manually

Use PostgreSQL 18, the Neon **production** branch, database `marketplace`, and the existing owner and runtime grants. Apply and verify all committed migrations, currently through version 018. In Neon Console select the production branch and copy its **direct** endpoint hostname, with connection pooling off. Use the `marketplace_owner` password for this operator step. The direct host identifies the branch's endpoint. PostgreSQL does not return the Console branch label as part of this verification. [Neon connection setup](https://neon.com/docs/connect/connect-from-any-app)

From the repository root in PowerShell, run the following close to the initial deployment date. The password prompt is masked. The owner URL is set only for the command and cleared afterwards.

```powershell
$neonEndpoint = Read-Host "Direct PostgreSQL hostname from the Neon production branch"
$neonOwnerPassword = Read-Host "marketplace_owner password" -AsSecureString
$neonPasswordBuffer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($neonOwnerPassword)
try {
    $neonEncodedPassword = [Uri]::EscapeDataString(
        [Runtime.InteropServices.Marshal]::PtrToStringBSTR($neonPasswordBuffer)
    )
    $env:NEON_DEMO_DATABASE_URL = "postgresql://marketplace_owner:${neonEncodedPassword}@${neonEndpoint}:5432/marketplace?sslmode=verify-full"

    Push-Location backend
    try {
        go run ./cmd/dbverify seed-neon-demo --confirm-neon-production --endpoint $neonEndpoint
        if ($LASTEXITCODE -ne 0) { throw "Demo seeding failed" }
    } finally {
        Pop-Location
    }
} finally {
    Remove-Item Env:NEON_DEMO_DATABASE_URL -ErrorAction SilentlyContinue
    Remove-Variable neonEncodedPassword -ErrorAction SilentlyContinue
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($neonPasswordBuffer)
    $neonOwnerPassword.Dispose()
}
```

The CLI compares the independently supplied endpoint to the connection hostname and requires verified TLS and the exact database and login. Inside one audited transaction it checks PostgreSQL 18, the connected owner and the complete applied Goose version set expected by this checkout. Run it while schema migrations are idle. The success message is `Neon demo fixtures and integrity audit passed`.

The launch fixture supplies 30 available synthetic keys to each of 19 intentionally purchasable fixture offers on an empty database. It preserves the sold-out offer and excludes inactive seller, offer, platform and region fixtures from the extra stock. Existing IDs and statuses keep their original values, so rerunning the command does not replenish purchased keys. The fixture clock anchors the active banner, a scheduled example banner and a recent Best Sellers purchase to first insertion. The recent synthetic purchase falls out of the existing 30-day window naturally. The repository fixtures include one inactive fictional buyer and two fictional completed purchases. The process neither reads another database nor imports user activity.

## Create the Render web service

Create a Render Web Service using the Docker runtime for the reviewed repository branch. Use the repository root for the build context and the root `Dockerfile`. Use the default image entrypoint and Render's default TCP health check. The image binds to `0.0.0.0:PORT` and contains the Vite build and Go API. Both use the same public origin. [Render Docker services](https://render.com/docs/docker) · [Port binding](https://render.com/docs/web-services#port-binding) · [Health checks](https://render.com/docs/health-checks)

Set the following runtime variables in Render. The database user in this configuration is **marketplace_runtime**. Keep the owner URL in the manual workflow above.

| Variable | Value |
|---|---|
| `DATABASE_URL` | `postgresql://marketplace_runtime:<encoded-password>@<direct-production-endpoint>:5432/marketplace?sslmode=verify-full` |
| `AUTH_MODE` | `production` |
| `AUTH_ORIGIN` | Exact public HTTPS origin, for example `https://<service>.onrender.com` without a trailing slash |
| `AUTH_CSRF_SECRET` | An independently generated 32-byte secret encoded as unpadded URL-safe Base64 |
| `CHECKOUT_QUOTE_SECRET` | A second independently generated 32-byte secret encoded as unpadded URL-safe Base64 |

Render provides `PORT` and the image supplies `APP_MODE=production` and `WEB_ROOT`. Leave `HTTP_ADDR` unset so the hosted port is used. Production startup requires the settings above and verifies the PostgreSQL connection and authentication database access before binding the listener. Invalid settings or an unusable connection cause a non-zero exit with sanitized diagnostics. The image carries a public CA bundle for TLS verification. Exchange rates refresh asynchronously and the app can start with EUR display during an ECB outage. Goose and demo seeding remain separate operator actions.

The pool sets `statement_timeout`, `lock_timeout` and `idle_in_transaction_session_timeout` from `DATABASE_QUERY_TIMEOUT` (3 seconds by default) and sets `pg_trgm.similarity_threshold` to `0.30` after opening each physical connection. This also applies when the pool replaces a connection. PostgreSQL must accept the settings before the connection enters the pool.

If pool startup fails, the server logs a sanitized `error` object with a `category`, a `stage` and a five-character `sqlstate` when PostgreSQL provides one. The stage identifies pool configuration, connection, session settings or the startup ping. Connection URLs and driver messages are excluded.

### Registration and CSRF diagnostics

Set `AUTH_ORIGIN` to the exact origin in the browser's registration request. For the current Render URL, the value is `https://pixel-relay-1b23.onrender.com`. It includes the HTTPS scheme and hostname, with no path, trailing slash or explicit default port. Render terminates TLS at the edge and forwards HTTP to the container. The application compares the browser's `Origin` header with the configured HTTPS origin. Forwarded host and scheme headers carry no authority in that decision. [Render HTTPS behavior](https://render.com/docs/web-services#connecting-from-the-public-internet)

Registration and login check Origin before issuing a secure, HttpOnly session cookie and a session-bound CSRF token. Authenticated mutations then require both the cookie and the `X-CSRF-Token` header. On a 403, find the response's `requestId` in the application logs as `request_id`. The updated logs include `csrf_rejection` with `origin_missing`, `origin_multiple`, `origin_mismatch`, `token_missing`, `token_multiple` or `token_invalid`. For `origin_mismatch`, compare the browser's Origin with the deployed `AUTH_ORIGIN` exactly. Request log entries exclude raw Origin headers, cookies, credentials and tokens.

## Verify the deployed origin

1. Open the public HTTPS homepage and verify the hero, catalogue data and recent Best Sellers.
2. Open a product URL directly and reload it. Confirm the HTML, bundled assets and API requests come from the same origin. Check that `/api/v1/unknown` returns JSON 404.
3. With a dedicated demo account, register, add a synthetic offer to the cart, and complete a simulated purchase. Check My Orders, ownership and the explicit reveal flow.
4. Verify the browser uses the secure session cookie and sign-out works. Treat any credentials or key values as private during review.
