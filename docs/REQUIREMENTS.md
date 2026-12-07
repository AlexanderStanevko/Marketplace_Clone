# Requirements and scope

Source: **Eneba Intern Assignment 2027**, supplied two-page PDF. Delivery within seven days of receiving it; reply to the registration email. Technical mandates: React (TS preferred), PHP or Go backend, REST or GraphQL, any database. Submission requires GitHub link(s), public free-tier deployment URL, and full AI history (Markdown or chat link). AI is encouraged; the author must explain all code. The proposed scope below is our interpretation, not additional Eneba requirements.

## Functional acceptance criteria

| ID | Assignment area | MVP acceptance criteria |
|---|---|---|
| R01 | Store | Paginated catalog of every seeded product, including unavailable products; filter by platform, region and price, sort by relevance/name/price, search by title. URL represents current filters; clear/reset works. Loading, no results and error states. |
| R02 | Homepage | Hero banner, best sellers and deals from separate logical backend providers. Server controls section ordering, title and items; no fixture content in React. Broken section shows a localized error/omits safely without breaking the page. |
| R03 | Search | Available on all app layouts (full search on marketplace; compact search link/control on auth/checkout). Suggestions and full catalog results use the same search rules. Case-insensitive exact, partial and approximate matching; demonstrable typo results. Keyboard navigation and stale-response protection. |
| R04 | Product | Title, cover, description, platform, region and activation info. Compare multiple sellers, price, rating and availability; select an actual offer. Sold-out offers cannot be purchased. |
| R05 | Cart | Guest local cart and signed-in persistent cart. Add a selected offer, change quantity or remove it. Prices and availability refreshed by backend. Login preserves cart; merge rules documented. |
| R06 | Checkout | Signed-in only. Server computes quote and validates stock, supports clearly simulated success and failure; success creates one order and assigns one synthetic key per purchased unit. Buyers retrieve keys separately through the owner-checked endpoint. Atomic allocation, safe retry, no real card details. |
| R07 | Auth | Email/password registration, sign-in, sign-out, session restoration and route protection. Return to intended checkout after login. Backend enforces access independent of UI. |
| R08 | Orders | Signed-in users can list and open their own orders and reveal purchased keys; other users cannot access them. Keys remain stable on refresh. |
| R09 | Styling | Eneba-inspired desktop and mobile layouts; shared tokens and components; visual checks at 390, 768, 1440 and 1920 CSS px. |
| R10 | Delivery | Public working demo with seeded data, setup and test instructions, GitHub link and complete AI history artifact/link. Verify from a clean browser and clean clone. |

## Proposed scope boundaries

- English UI, EUR only; seeded sellers and digital game-key products with platform/region variants treated as separate catalog SKUs. Target 40–60 products, 5–8 fictional sellers and several offers per representative product. Minimum: 20 useful products, several multi-seller products, stock and sold-out examples. Seed banners and homepage rules too.
- No seller portal, real marketplace integration, top-up fulfillment, real payment provider, OAuth, email delivery, account recovery, multi-currency, reviews submission, promotions engine, taxation calculation, wishlists or admin UI. Seller ratings are demo metadata. No extra service fee for MVP; total is the sum of server prices, displayed transparently.
- Use fictional activation keys, no official payment/account collection; clearly label public demo as unofficial. Reference styling does not authorize redistribution of original logos, cover images or fonts.
- Cart is public; checkout/payment and order history are protected. Guest login merges guest cart into account cart. No payment or order exists until a simulated successful checkout is committed.

## Quality goals

Reproducible local setup, deterministic seed data, accessible keyboard and responsive UI, no obvious horizontal overflow at reference widths, secure ownership enforcement, transactional purchase and meaningful automated tests. Prefer a complete purchase flow over optional features. No claim of production readiness or real payment compliance.
