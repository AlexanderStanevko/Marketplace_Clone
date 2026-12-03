# REST API contract (v1 draft)

All endpoints below are relative to `/api/v1`. JSON requests and responses; ISO UTC dates; UUID strings; EUR amounts in integer cents. Success returns resource JSON (204 for successful logout). Errors return `{ "error": { "code": "OUT_OF_STOCK", "message": "Review your cart", "details": {}, "requestId": "..." } }`. `code` is a stable machine identifier from the `contracts/error-codes.json` registry, which grows as endpoints are implemented. The API `message` is a safe centrally defined English fallback, not the frontend UI source; frontend maps `code` to its localized error namespace and ignores arbitrary server text. Structured field errors carry stable codes and safe interpolation parameters. Unknown/transport-only errors use a generic localized client fallback. Never expose internal SQL or stack traces. Use 400 for malformed input, 401 missing/expired authentication, 403 CSRF failures, 404 missing or non-owned order, 409 conflicts, 422 invalid fields, 429 throttling, 503 temporary unavailability. Authenticated mutations require CSRF header and valid Origin. See architecture for session issuance.

| Method | Path | Access / request | Response |
|---|---|---|---|
| GET | /health | Public process liveness | 200 `{ "status": "ok" }` |
| GET | /homepage | Public | `{ sections: HomepageSection[] }` |
| GET | /products | Public; filters below | `{ items, page, pageSize, total, facets }` |
| GET | /products/{slug} | Public | Product detail with available and sold-out offers |
| GET | /search/suggestions | Public; q, limit (max 10) | Product summaries, ranked |
| POST | /auth/register | Public; email, password | 201 `{ user, csrfToken }`, sets session cookie |
| POST | /auth/login | Public; email, password | `{ user, csrfToken }`, sets session cookie |
| GET | /auth/me | Auth | `{ user, csrfToken }` |
| POST | /auth/logout | Auth | 204; revokes session |
| POST | /cart/preview | Public; offerId/quantity array | Guest cart quote, current price, availability, issue flags; no persisted cart |
| GET | /cart | Auth | Cart with current prices and version |
| POST | /cart/merge | Auth; items, Idempotency-Key | Updated cart + adjustment/rejection details |
| PUT | /cart/items/{offerId} | Auth; quantity 1–10 | Updated cart; set absolute quantity |
| DELETE | /cart/items/{offerId} | Auth | Updated cart |
| POST | /checkout/quote | Auth | `{ quoteToken, expiresAt, cart, totalCents, currency }` |
| POST | /checkout | Auth; `{ quoteToken, simulation: "success" \| "decline" }`, Idempotency-Key | 201 `{ orderId, status: "paid" }`; successful replay returns same order, 409 stale quote/stock/changed request or simulated decline |
| GET | /orders | Auth; page, pageSize | Own order metadata, no keys |
| GET | /orders/{id} | Auth | Own order detail including purchased keys |

Operational endpoints outside the API namespace: `/healthz` exposes the same process liveness check, and `/readyz` is planned for database readiness. The health paths accept GET and HEAD and return `Cache-Control: no-store` and a server-generated `X-Request-ID`. Unknown paths and unsupported methods use the safe JSON error envelope with `NOT_FOUND` and `METHOD_NOT_ALLOWED`. See the [implemented OpenAPI contract](../contracts/openapi.yaml) and [current error registry](../contracts/error-codes.json). Auth routes don't accept arbitrary redirect URLs; validate internal paths. Public cart preview is bounded (e.g. maximum 20 distinct offers), computes no reservation; reject oversized input. Guest carts use same limits as account carts.

## Catalog query

`GET /products?q=cyberpnk&platform=steam&region=global&minPriceCents=1000&maxPriceCents=5000&sort=relevance&page=1&pageSize=24`

Allow repeat parameters for platforms and regions. Sort values `relevance`, `price_asc`, `price_desc`, `name_asc`, `newest`. Default relevance with query, newest without. Stable secondary ID sort; unavailable products last for price sort; exclude unavailable from price range filtering. Apply filters to minimum available offer price. Page size 1–48, max query length 100, validate enums and range. Facets may be static supported values initially. Catalog products remain distinct per platform and region.

## Shapes (illustrative contracts)

```ts
type ProductSummary = {
  id: string; slug: string; title: string; coverUrl: string;
  platform: string; region: string;
  minPriceCents: number | null; referencePriceCents: number | null;
  currency: 'EUR'; available: boolean;
};
type Offer = {
  id: string; seller: { id: string; name: string; ratingPercent: number };
  priceCents: number; currency: 'EUR'; availableQuantity: number;
};
type ProductDetail = ProductSummary & {
  description: string; activationInstructions: string; offers: Offer[];
};
type HomepageSection =
  | { id: string; type: 'hero_banner'; title: string; status: 'ok'; items: { id: string; title: string; imageUrl: string; targetPath: string }[] }
  | { id: string; type: 'best_sellers' | 'deals'; title: string; status: 'ok'; items: ProductSummary[] }
  | { id: string; type: string; title: string; status: 'unavailable'; items: [] };
type CartLine = {
  offerId: string; product: ProductSummary; sellerName: string;
  quantity: number; unitPriceCents: number | null; availableQuantity: number;
  lineTotalCents: number | null; issue: 'unavailable' | 'insufficient_stock' | null;
};
type Cart = { version: number; items: CartLine[]; totalCents: number; currency: 'EUR'; canCheckout: boolean };
```

Quote token is opaque to client; server binds user, cart version, offer prices/quantities and expiry. It is not a stock hold. Idempotency-Key is required for checkout and cart merge; random UUID generated per intended operation and reused on uncertain network outcome; changing payload with the same key returns conflict. On `PRICE_CHANGED`, `STALE_QUOTE` or `OUT_OF_STOCK`, refresh cart and quote and require explicit confirmation before new attempt. On `PAYMENT_DECLINED` retain cart and show clear demo failure; a new attempt gets a new key. API responses containing session, cart, quote or key data use `Cache-Control: no-store`.

Order detail: `{ id, createdAt, totalCents, currency, items: [{ id, productTitle, platform, region, sellerName, unitPriceCents, digitalKey }] }`. One item per unit. Never expose raw inventory keys in catalog, cart or order list.

Maintain an OpenAPI contract and public error-code catalog during implementation; verify parity between backend mapping, frontend types and English translation keys; this draft is the baseline, not a generated client or a live endpoint verification.
