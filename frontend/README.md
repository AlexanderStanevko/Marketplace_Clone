# Frontend

Independent React, TypeScript and Vite application. The original styles in `src/shared/styles/` are loaded once at application startup.

## Run locally

Use Node.js 24.15+ on the Node 24 release line (or Node 26+) and npm. From this directory, run `npm ci` and `npm run dev`. Open `http://127.0.0.1:5173` to see the Pixel Relay marketplace shell. Home, `/products` and not-found share navigation and a footer. The homepage and catalog load data through Axios and TanStack Query. Start the migrated and seeded backend to browse real data, or run the frontend independently to see the localized request error and retry state. Search, account and cart controls remain visibly unavailable.

The Vite development proxy forwards `/api` to `http://127.0.0.1:8080`. To change the target, copy `.env.example` to `.env.local` and edit `API_PROXY_TARGET`. Production assets expect the API at the same origin. `npm run preview` serves the production build locally.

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

Use `@/` through module public APIs and relative imports within each module. Shared infrastructure owns the Axios transport and typed English locales. App owns routing and the application QueryClient. The shell composes native controls in `shared/ui`, widgets in `widgets/`, and routes under the marketplace layout in `app/`. `entities/product` owns the shared ProductCard and ProductGrid. Catalog pagination comes from the URL, and the homepage uses one aggregate query with 60 seconds of freshness. Route titles and interface text use typed English resources. See the [engineering standards](../docs/ENGINEERING_STANDARDS.md) and [browser verification](../docs/TESTING.md#task-005-catalog-and-homepage-verification).
