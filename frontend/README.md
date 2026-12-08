# Frontend

Independent React, TypeScript and Vite application. The original styles in `src/shared/styles/` are loaded once at application startup.

## Run locally

Use Node.js 24.15+ on the Node 24 release line (or Node 26+) and npm. From this directory, run `npm ci` and `npm run dev`. Open `http://127.0.0.1:5173` to see the Pixel Relay marketplace shell. Home, `/products` and not-found share navigation and a footer. Start the migrated and seeded backend to browse real data and use global search. Catalog filters and sorting are shareable by URL. The frontend also renders independently and shows localized retry states when the API is unavailable.

The Vite development proxy forwards `/api` to `http://127.0.0.1:8080`. To change the target, copy `.env.example` to `.env.local` and edit `API_PROXY_TARGET`. Production assets expect the API at the same origin. `npm run preview` serves the production build locally.

Product cards and search suggestions open `/products/:slug`. The detail page uses one aggregate query with 10 seconds of freshness and local selection by offer ID. Browser Back restores the source page and its URL criteria. Use the existing protected database setup and Vite preview to run the [product-details browser verification](../docs/TESTING.md#task-007-product-details-verification).

## Commands

| Command                      | Purpose                                                                                       |
| ---------------------------- | --------------------------------------------------------------------------------------------- |
| `npm run lint`               | Oxlint with React, accessibility, TypeScript and import rules                                 |
| `npm run format`             | Oxfmt with import sorting                                                                     |
| `npm run format:check`       | Check formatting                                                                              |
| `npm run typecheck`          | Strict TypeScript checks                                                                      |
| `npm run check:architecture` | Check FSD boundaries, component types and copy, CSS tokens and the implementation line budget |
| `npm test`                   | Run Vitest once                                                                               |
| `npm run test:watch`         | Run Vitest in watch mode                                                                      |
| `npm run build`              | Typecheck and build to `dist/`                                                                |

Use `@/` through module public APIs and relative imports within each module. Shared infrastructure owns the Axios transport and typed English locales. App owns routing and the application QueryClient. `entities/product` owns the shared ProductCard, ProductGrid and canonical catalog URL. The product-search feature debounces normalized suggestions by 300 ms and caches them for 30 seconds. Catalog results stay fresh for 15 seconds and the independently fetched filter options for five minutes. The homepage uses one aggregate query with 60 seconds of freshness. See the [engineering standards](../docs/ENGINEERING_STANDARDS.md) and [browser verification](../docs/TESTING.md#task-006-catalog-search-verification).
Buyer sign-in and registration are available at `/login` and `/register`. Start an auth-enabled backend and use the exact Vite origin configured in `AUTH_ORIGIN`. The app retains the session via an HttpOnly cookie and uses one in-memory session query. [Backend authentication setup](../backend/README.md#buyer-authentication)

The `/cart` route uses the selected offer and the backend's current price and stock. The guest cart stores only offer positions in localStorage. Account carts use account-scoped server state. Secure contexts with Web Locks and writable storage support a durable, cross-tab add and merge retry. An unresolved intent can be retried only by its original buyer, and an expired intent requires explicit review of the current cart. [Cart verification](../docs/TESTING.md#task-009-shopping-cart)

Cart links to `/checkout` when every line can be purchased. Guests return there after authentication and checkout waits for the cart merge. Checkout prepares a signed quote after reconciliation and offers a deliberate simulated payment action. The compact layout also includes purchase confirmation, `/orders` and `/orders/:orderId`. For an uncertain confirmation, keep the current tab and use its retry action. After reload, review any outstanding confirmation and refresh the cart and newest orders before preparing a new quote. Purchased keys require explicit reveal on purchase confirmation or order details. [Backend checkout setup](../backend/README.md#checkout-and-orders-upgrade)
