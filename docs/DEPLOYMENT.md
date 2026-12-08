# Pixel Relay deployment

## Seed the Neon demo manually

Task 011 assumes PostgreSQL 18, the Neon **production** branch, database `marketplace`, verified migrations 001–015, and existing owner and runtime grants. In Neon Console select the production branch and copy its **direct** endpoint hostname, with connection pooling off. Use the `marketplace_owner` password for this operator step. The direct host identifies the branch's endpoint. PostgreSQL does not return the Console branch label as part of this verification. [Neon connection setup](https://neon.com/docs/connect/connect-from-any-app)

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

The CLI compares the independently supplied endpoint to the connection hostname and requires verified TLS and the exact database and login. Inside one audited transaction it checks PostgreSQL 18, the connected owner and the complete applied Goose version set through 015. Run it while schema migrations are idle. The success message is `Neon demo fixtures and integrity audit passed`.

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

Render provides `PORT` and the image supplies `WEB_ROOT`. Leave `HTTP_ADDR` unset so the hosted port is used. Use the direct PostgreSQL connection because the existing Go pool sets session options. The image carries a public CA bundle for TLS verification. Startup opens the database pool and serves the build. Goose and demo seeding remain separate operator actions.

## Verify the deployed origin

1. Open the public HTTPS homepage and verify the hero, catalogue data and recent Best Sellers.
2. Open a product URL directly and reload it. Confirm the HTML, bundled assets and API requests come from the same origin. Check that `/api/v1/unknown` returns JSON 404.
3. With a dedicated demo account, register, add a synthetic offer to the cart, and complete a simulated purchase. Check My Orders, ownership and the explicit reveal flow.
4. Verify the browser uses the secure session cookie and sign-out works. Treat any credentials or key values as private during review.
