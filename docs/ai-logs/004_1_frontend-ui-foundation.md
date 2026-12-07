# Task 004 — Frontend UI Foundation

Source: native Codex session archive. User and assistant message text is reproduced in chronological order.

<!-- native-message:2336 -->

## User

> [!TIP]
> <external_ide_context># Context from my IDE setup:
>
> ## Active file: backend/internal/tooling/dbverify/schema.go
>
> ## Open tabs:
> - schema.go: backend/internal/tooling/dbverify/schema.go
> - cli.go: backend/internal/tooling/dbverify/cli.go
> - bootstrap_development_test.sql: backend/db/safety/bootstrap_development_test.sql
> - TASK_003_2_ENGINEERING_STANDARDS_TOOLING_PLAN.md: docs/TASK_003_2_ENGINEERING_STANDARDS_TOOLING_PLAN.md
> - PROJECT_TREE.md: docs/PROJECT_TREE.md
> </external_ide_context>

<!-- native-message:2337 -->

## User

> [!TIP]
> \# Task 004 — Frontend UI Foundation\
> \
> \## 1. Objective\
> \
> Implement the reusable frontend UI foundation for the marketplace according to the existing approved architecture, visual audit, design system and engineering conventions.\
> \
> Tasks 001, 002, 003, 003.1 and 003.2 are accepted.\
> \
> The existing database and backend foundation must remain intact. Deferred tooling improvements are not part of this task.\
> \
> The objective is to establish a visually coherent, accessible and responsive application shell without prematurely implementing marketplace business functionality.\
> \
> \## 2. Mandatory context\
> \
> Before modifying any files, read:\
> \
> \- \`AGENTS.md\`\
> \- \`README.md\`\
> \- \`frontend/README.md\`\
> \- \`docs/REQUIREMENTS.md\`\
> \- \`docs/ARCHITECTURE.md\`\
> \- \`docs/DESIGN_SYSTEM.md\`\
> \- \`docs/VISUAL_AUDIT.md\`\
> \- \`docs/visual-evidence.json\`\
> \- \`docs/ENGINEERING_STANDARDS.md\`\
> \- \`docs/DOMAIN_DESIGN_ROADMAP.md\`\
> \- \`docs/ROADMAP.md\`\
> \- \`docs/TESTING.md\`\
> \- \`docs/IMPLEMENTATION_REPORT.md\`\
> \
> Pay particular attention to milestone 004 in Section 14 of the Domain Design Roadmap.\
> \
> Inspect the existing frontend implementation, CSS tokens, semantic theme, application providers, routing, i18n configuration, Oxc configuration and architecture checks.\
> \
> Preserve all existing user changes.\
> \
> Do not re-scaffold the project.\
> \
> \## 3. Engineering standards\
> \
> All previously approved engineering standards remain mandatory.\
> \
> Apply:\
> \
> \- SOLID where appropriate.\
> \- DRY.\
> \- KISS.\
> \- YAGNI.\
> \- Composition over inheritance.\
> \- Separation of concerns.\
> \- Single source of truth.\
> \- High cohesion and low coupling.\
> \- Explicit dependencies.\
> \- Meaningful naming.\
> \- Native-first implementation.\
> \
> Do not introduce design patterns merely to demonstrate their use.\
> \
> Prefer existing libraries, browser capabilities and project infrastructure over new custom frameworks.\
> \
> Do not introduce new dependencies without a concrete, documented justification.\
> \
> \## 4. Technology baseline\
> \
> Preserve the existing technology stack:\
> \
> \- React.\
> \- Strict TypeScript.\
> \- Vite.\
> \- React Router.\
> \- TanStack Query.\
> \- Axios.\
> \- i18next and react-i18next.\
> \- CSS Modules.\
> \- Native CSS.\
> \- CSS custom properties.\
> \- CSS cascade layers.\
> \- Oxlint.\
> \- Oxfmt.\
> \
> Do not introduce:\
> \
> \- Sass or SCSS.\
> \- Tailwind CSS.\
> \- CSS-in-JS.\
> \- An external UI component framework.\
> \- Redux or Zustand.\
> \- ESLint.\
> \- Prettier.\
> \- EditorConfig.\
> \- Stylelint.\
> \- React Compiler.\
> \- Additional build or orchestration frameworks.\
> \
> Retain the existing independent frontend and backend applications.\
> \
> \## 5. Feature-Sliced Design\
> \
> Continue following the established dependency direction:\
> \
> app → pages → widgets → features → entities → shared\
> \
> Organize newly implemented functionality in the appropriate FSD layers.\
> \
> Use:\
> \
> \- \`app/\` for application composition, providers, layouts and routing.\
> \- \`pages/\` for route-level composition.\
> \- \`widgets/\` for meaningful page-level UI blocks.\
> \- \`shared/ui/\` for reusable domain-independent UI components.\
> \- \`shared/styles/\` for the established CSS foundation.\
> \- Existing shared API, configuration and localization modules.\
> \
> Do not create empty feature or entity directories for future functionality.\
> \
> Do not create unnecessary segments inside small components.\
> \
> \### Import conventions\
> \
> \- Relative imports within the same slice or module.\
> \- \`@/\` alias imports through public APIs across slice boundaries.\
> \- Explicit public exports through appropriate \`index.ts\` files.\
> \- No deep cross-slice imports.\
> \- No upward layer dependencies.\
> \- No alias imports into the importing module itself.\
> \- No imports from a higher-level router into lower-level widgets.\
> \
> Preserve the existing architecture checker.\
> \
> \## 6. File organization and TypeScript\
> \
> Keep applicable handwritten components, hooks, utilities and abstractions within the established 150-physical-line limit.\
> \
> Count imports, comments and blank lines.\
> \
> Document justified exceptions.\
> \
> Do not artificially fragment cohesive code.\
> \
> Use dedicated co-located type files for:\
> \
> \- Component props.\
> \- Component variants.\
> \- Named configuration contracts.\
> \- Hook contracts.\
> \- Domain and API types when introduced later.\
> \
> For example:\
> \
> \`\`\`text\
> shared/ui/button/\
> ├── Button.tsx\
> ├── Button.types.ts\
> ├── Button.module.css\
> └── index.ts\
> \`\`\`\
> \
> Create additional files only when they have meaningful responsibilities.\
> \
> Do not declare named component props or interfaces inside component implementation files.\
> \
> Avoid unjustified \`any\`, unsafe type assertions, duplicated types and unnecessary generic abstractions.\
> \
> \## 7. Semantic constants and configuration\
> \
> Apply the Semantic Constants, Configuration and Source Ownership standard approved in Task 003.2.\
> \
> Use named, appropriately typed values for:\
> \
> \- Route paths.\
> \- Component variants.\
> \- Reusable configuration.\
> \- Meaningful UI limits.\
> \- Navigation definitions.\
> \- Repeated protocol and technical identifiers.\
> \
> Keep values within their owning modules.\
> \
> Use centralized validated configuration for environment-dependent settings.\
> \
> Do not introduce global constants or types dumping grounds.\
> \
> Do not mechanically extract obvious local literals or ordinary language constructs into meaningless constants.\
> \
> Do not hardcode machine-specific paths.\
> \
> \## 8. CSS architecture and design system\
> \
> Reuse the existing CSS foundation under:\
> \
> \`frontend/src/shared/styles/\`\
> \
> Preserve:\
> \
> \- Primitive palette.\
> \- Semantic theme.\
> \- Typography tokens.\
> \- Spacing tokens.\
> \- Layout tokens.\
> \- Sizing tokens.\
> \- Border and radius tokens.\
> \- Motion tokens.\
> \- Reset and base styles.\
> \- Existing cascade layer order.\
> \
> Import the shared stylesheet only once.\
> \
> Use colocated \`\*.module.css\` files for component styles and the established components cascade layer.\
> \
> Use semantic CSS variables instead of raw colors.\
> \
> Do not duplicate existing tokens.\
> \
> Do not create global tokens for every one-off layout measurement.\
> \
> Use native CSS features, including Flexbox, Grid, custom properties, media queries and native nesting where appropriate.\
> \
> Do not copy original Eneba CSS selectors or third-party stylesheets.\
> \
> If an existing token requires adjustment, document the reason and distinguish measured reference values from proposed project decisions.\
> \
> \## 9. Application layouts\
> \
> Implement the MarketplaceLayout and the necessary reusable layout foundation for the future AuthLayout and CheckoutLayout according to \`DESIGN_SYSTEM.md\`.\
> \
> Use React Router layout composition where appropriate.\
> \
> The marketplace layout should provide:\
> \
> \- Shared header.\
> \- Main content area.\
> \- Shared footer.\
> \- Responsive container behavior.\
> \- Semantic landmarks.\
> \- Consistent page spacing.\
> \- Appropriate keyboard navigation.\
> \
> Auth and checkout layout foundations may reuse compact navigation and search-access structures.\
> \
> Do not implement complete authentication or checkout pages during this task.\
> \
> Do not create unused layout abstractions solely for future possibilities. Where a layout cannot yet be used meaningfully, document its intended composition and implement it when its first real page is introduced.\
> \
> \## 10. Header and navigation\
> \
> Implement the responsive marketplace header using the existing visual audit and design tokens.\
> \
> Provide the visual foundation for:\
> \
> \- Original marketplace branding.\
> \- Primary navigation.\
> \- Global search.\
> \- Account controls.\
> \- Cart controls.\
> \
> Keep the header responsive and keyboard accessible.\
> \
> Separate reusable UI from future search, authentication and cart business behavior.\
> \
> Only wire navigation destinations that are actually available.\
> \
> Do not create misleading active controls, fake search results, simulated authentication state or hardcoded cart quantities.\
> \
> Clearly distinguish temporarily unavailable functionality where it is represented in the shell.\
> \
> Do not implement real search, authentication or cart logic.\
> \
> \## 11. Footer\
> \
> Implement a compact responsive footer consistent with the marketplace visual language.\
> \
> Use semantic HTML and accessible links.\
> \
> Identify the application as an unofficial educational demonstration.\
> \
> Do not invent social links, external destinations or unsupported marketplace services.\
> \
> Do not add large amounts of placeholder content.\
> \
> \## 12. Shared UI components\
> \
> Implement the minimum reusable UI components needed by the application shell.\
> \
> Initial candidates:\
> \
> \- Container.\
> \- Button.\
> \- IconButton.\
> \- Input.\
> \
> Introduce the following only when a concrete use case exists:\
> \
> \- Checkbox.\
> \- Select.\
> \- Badge.\
> \- Tabs.\
> \- Dialog or Drawer.\
> \- Pagination.\
> \- Skeleton.\
> \- ErrorState.\
> \- EmptyState.\
> \
> Keep domain-specific components outside Shared UI.\
> \
> ProductCard, OfferRow, FilterPanel, SearchBox, CartLine and OrderSummary belong to their corresponding feature or domain responsibilities when implemented.\
> \
> \### Component behavior\
> \
> Use native semantic HTML elements.\
> \
> Support relevant states:\
> \
> \- Default.\
> \- Hover.\
> \- Keyboard focus.\
> \- Disabled.\
> \- Loading.\
> \- Error.\
> \
> Use typed component variants.\
> \
> Preserve accessible names, form labels and native element behavior.\
> \
> Avoid clickable divs, unnecessary wrapper layers and custom implementations of standard browser controls.\
> \
> Do not build a comprehensive component library in advance.\
> \
> \## 13. Localization\
> \
> Preserve the existing centralized typed i18next configuration.\
> \
> English remains the default and fallback language.\
> \
> All static user-facing text must originate from the existing typed locale resources.\
> \
> This includes:\
> \
> \- Navigation labels.\
> \- Button labels.\
> \- Search placeholders.\
> \- Accessibility labels.\
> \- Footer text.\
> \- Document titles.\
> \- Loading and error messages.\
> \- Empty and not-found states.\
> \
> Use appropriate locale namespaces.\
> \
> Do not hardcode user-facing strings in React components.\
> \
> Do not put future backend-driven product names, seller names or homepage content into translation files.\
> \
> Preserve the existing public error-code contract and frontend error resolver.\
> \
> \## 14. State management and performance\
> \
> Preserve:\
> \
> \- React StrictMode.\
> \- The existing single QueryClient.\
> \- Existing shared Axios configuration.\
> \- Centralized error handling.\
> \
> Use local state for transient UI behavior.\
> \
> Do not introduce global state for the application shell.\
> \
> Do not use blanket memoization, unnecessary effects, duplicated state or context abstractions without a real need.\
> \
> Do not introduce dummy API requests.\
> \
> The application shell must remain independently renderable without PostgreSQL or a running backend.\
> \
> Do not restore the retired health-check endpoints or related frontend behavior.\
> \
> \## 15. Responsive design\
> \
> Follow the measured desktop proportions and proposed responsive behavior described in the existing design system.\
> \
> Preserve the intended 1240px outer marketplace container and 1200px content area where viewport width permits.\
> \
> Use adaptive layout rather than rigid fixed dimensions.\
> \
> Verify representative viewport widths:\
> \
> \- 390px.\
> \- 768px.\
> \- 1440px.\
> \- 1920px.\
> \
> Also inspect intermediate widths where layout transitions occur.\
> \
> Verify:\
> \
> \- No unintended horizontal page overflow.\
> \- Appropriate navigation adaptation.\
> \- Readable typography.\
> \- Correct content spacing.\
> \- Accessible mobile touch targets.\
> \- Consistent header and footer behavior.\
> \
> Do not claim that proposed responsive breakpoints were measured from the reference website.\
> \
> \## 16. Accessibility\
> \
> Preserve the agreed accessibility requirements.\
> \
> Verify:\
> \
> \- Semantic landmarks.\
> \- Logical heading hierarchy.\
> \- Accessible names and form labels.\
> \- Keyboard navigation.\
> \- Visible focus indicators.\
> \- Native disabled behavior.\
> \- Text contrast.\
> \- Reduced-motion preferences.\
> \- Layout behavior under browser zoom.\
> \- Escape and focus restoration if an overlay is introduced.\
> \
> Use native controls before custom accessibility implementations.\
> \
> Do not introduce an accessibility framework unnecessarily.\
> \
> \## 17. Assets and visual reference\
> \
> Use the existing design documentation and visual evidence as the reference.\
> \
> Use original or appropriately licensed assets.\
> \
> Do not redistribute original Eneba logos, product artwork, screenshots, fonts or CSS without permission.\
> \
> Retain the existing Arial fallback until a licensed font distribution is available.\
> \
> Document asset attribution where required.\
> \
> Do not introduce placeholder commercial data solely to make the application appear populated.\
> \
> Clearly distinguish observed visual evidence from project-specific design decisions.\
> \
> \## 18. Out of scope\
> \
> Do not implement:\
> \
> \- Public marketplace API endpoints.\
> \- Homepage providers or dynamic homepage sections.\
> \- Product catalog data fetching.\
> \- Product search or filtering.\
> \- Product details.\
> \- Seller comparison.\
> \- Registration or login.\
> \- Session handling.\
> \- Guest or authenticated cart.\
> \- Checkout.\
> \- Payment simulation.\
> \- Order history.\
> \- Digital key retrieval.\
> \- Production deployment.\
> \- CI/CD workflows.\
> \- Additional database infrastructure.\
> \- Further dbverify refactoring.\
> \- Deferred Task 003 tooling remediation.\
> \
> Keep the scope focused on frontend UI foundation.\
> \
> \## 19. Testing and verification\
> \
> Run all existing frontend quality gates:\
> \
> \`\`\`bash\
> npm run format:check\
> npm run lint\
> npm run typecheck\
> npm run check:architecture\
> npm run test\
> npm run build\
> \`\`\`\
> \
> Add focused behavioral tests for newly introduced reusable components and navigation behavior where applicable.\
> \
> Use Arrange–Act–Assert and descriptive test names.\
> \
> Reuse the existing test tooling. If additional browser or DOM testing support is genuinely required, document and justify it instead of introducing a general-purpose testing framework unnecessarily.\
> \
> Perform browser verification of:\
> \
> \- Independent frontend startup.\
> \- Header and footer.\
> \- Marketplace layout.\
> \- Implemented shared UI components.\
> \- Responsive behavior.\
> \- Keyboard navigation.\
> \- Focus and disabled states.\
> \- Reduced motion.\
> \- Not-found behavior.\
> \- Absence of unintended API requests.\
> \- Absence of browser console errors.\
> \
> Capture representative screenshots at the agreed viewport widths.\
> \
> Review the final Git diff.\
> \
> Do not suppress lint errors or weaken architecture checks merely to make verification pass.\
> \
> Report only checks that were actually executed.\
> \
> \## 20. Documentation and AI history\
> \
> Update relevant documentation, including:\
> \
> \- \`docs/DESIGN_SYSTEM.md\`, if implementation decisions require clarification.\
> \- \`docs/ARCHITECTURE.md\`, where the actual frontend structure has changed.\
> \- \`docs/TESTING.md\`.\
> \- \`docs/ROADMAP.md\`.\
> \- \`frontend/README.md\`.\
> \- \`docs/IMPLEMENTATION_REPORT.md\`.\
> \
> Preserve the existing engineering conventions without introducing unrelated standards.\
> \
> Append a dedicated report entry:\
> \
> \`Task 004 — Frontend UI Foundation\`\
> \
> Include completed scope, architecture decisions, implemented components, visual verification, changed files, dependency justification, actual test results, limitations and deferred work.\
> \
> Export the complete available native AI conversation according to \`AGENTS.md\`.\
> \
> Use the next available Task 004 transcript filename, for example:\
> \
> \`docs/ai-logs/004_1_frontend-ui-foundation.md\`\
> \
> Update the transcript index.\
> \
> Do not replace the full conversation with a summary or invent unavailable history.\
> \
> \## 21. Execution order\
> \
> 1\. Inspect the existing repository and frontend baseline.\
> 2\. Review the design system and visual audit.\
> 3\. Establish only the necessary shared UI components.\
> 4\. Implement the marketplace layout.\
> 5\. Implement header and footer.\
> 6\. Reconcile routing and localization.\
> 7\. Verify responsive behavior and accessibility.\
> 8\. Add focused behavioral tests.\
> 9\. Run all applicable quality gates.\
> 10\. Update documentation and implementation report.\
> 11\. Export the available native AI history.\
> \
> \## 22. Acceptance criteria\
> \
> Task 004 is complete when:\
> \
> \- The marketplace application shell is implemented.\
> \- Existing design tokens are reused.\
> \- Necessary shared components work correctly.\
> \- Layout and navigation are responsive.\
> \- Accessibility requirements are satisfied.\
> \- FSD boundaries are preserved.\
> \- Semantic constants and configuration conventions are followed.\
> \- Static UI text is localized.\
> \- No fake marketplace business data is introduced.\
> \- No unnecessary dependencies or speculative abstractions are added.\
> \- Existing backend and database functionality remains unaffected.\
> \- Frontend quality checks and production build pass.\
> \- Browser verification and representative screenshots are provided.\
> \- Documentation and AI history are updated.\
> \- Remaining limitations are explicitly disclosed.\
> \
> Do not create Git commits unless explicitly requested.\
> \
> Stop after Task 004.\
> \
> Do not proceed to Task 005 until the UI foundation has been reviewed and accepted.
>

<!-- native-message:2340 -->

## Assistant · progress

> [!IMPORTANT]
> I’ll read the Task 004 design evidence and inspect the frontend before editing. Then I’ll build the shell around the existing providers and verify it in the browser at the four requested widths.

<!-- native-message:2377 -->

## Assistant · progress

> [!IMPORTANT]
> The audit gives us the 1240px outer container, 1200px content area, and 55px search field. I’ll use those proportions with the existing purple and yellow tokens. The header will link to the available marketplace route and show search, account, and cart as disabled.

<!-- native-message:2508 -->

## Assistant · progress

> [!IMPORTANT]
> The browser confirmed the desktop dimensions and keyboard focus behavior. It also exposed two presentation issues: the desktop headline wrapped after “A,” and Chromium requested a missing favicon. I’ll tighten the headline, make the mobile controls more compact, and derive the favicon from the original brand mark before recapturing the screenshots.

<!-- native-message:2587 -->

## Assistant · progress

> [!IMPORTANT]
> The final Chromium run passed at all four requested widths and 16 intermediate widths. It also verified keyboard navigation, disabled controls, reduced motion, and 200% zoom, with zero API requests or console errors. I reviewed the screenshots and am adding them to the reviewer documentation.

<!-- native-message:2617 -->

## Assistant

> [!IMPORTANT]
> Implemented Task 004. Pixel Relay now has a responsive marketplace shell, localized navigation and page titles, a shared footer, and reusable Container, Button, IconButton, and Input components. Search, account, and cart are visibly disabled until their workflows are implemented. The existing design tokens, backend, and database foundation were preserved.
>
> All six frontend quality gates passed, including nine Vitest tests and the production build. Go tests and build also passed. Chromium verified the four requested widths, 16 intermediate widths, keyboard navigation, reduced motion, and 200% zoom, with zero API requests or browser errors. Manual screen-reader and cross-browser checks remain open.
>
> **Screenshots** · [390 px](D:/Projects/Internship/Marketplace_Eneba/docs/screenshots/task-004/marketplace-390.png) · [768 px](D:/Projects/Internship/Marketplace_Eneba/docs/screenshots/task-004/marketplace-768.png) · [1440 px](D:/Projects/Internship/Marketplace_Eneba/docs/screenshots/task-004/marketplace-1440.png) · [1920 px](D:/Projects/Internship/Marketplace_Eneba/docs/screenshots/task-004/marketplace-1920.png)
>
> The [implementation report](D:/Projects/Internship/Marketplace_Eneba/docs/IMPLEMENTATION_REPORT.md#task-004--frontend-ui-foundation) and [native AI transcript](D:/Projects/Internship/Marketplace_Eneba/docs/ai-logs/004_1_frontend-ui-foundation.md) are ready for review. No commits were created.
