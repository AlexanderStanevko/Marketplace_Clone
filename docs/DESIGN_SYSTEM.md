# Design system — native CSS

Reference: two user-captured public Eneba audit runs on 2026-12-02. See [visual audit](VISUAL_AUDIT.md) and `visual-evidence.json` for provenance. **Measured** = captured computed style; **proposed** = our semantic mapping, extrapolation or accessibility improvement. No original custom property names or exact media rules were recovered. Our token names are original to this project.

## Foundation

Native CSS + CSS Modules, CSS custom properties, cascade layers and native nesting where supported. No Sass, Tailwind or CSS-in-JS. Import `shared/styles/index.css` once; component CSS is colocated in `*.module.css`, wrapped in `@layer components`. Primitive palette → semantic theme → local component styles. Avoid global component selectors; raw colors live in palette/theme only. Theme overrides change semantic values without changing components; no theme switch required. Use plain media queries until an actual need for a build-time custom-media plugin exists.

The existing `--shadow-modal` declaration in `tokens/borders.css` retains its original RGB value. The local architecture check allows that specific declaration and checks the rest of the file.

| Role | Value | Evidence / status |
|---|---|---|
| Page surface | #4618AC | Measured body homepage/store/cart |
| Card surface | #1F0A4D | Measured desktop card |
| Panel surface | #351183 | Measured populated cart panel |
| Filter panel | #5825CC | Measured desktop store filter |
| Auth page | #1F0A4E | Measured login body |
| Auth input | #3D1596 | Measured login input |
| Primary action | #FAD318 | Measured primary buttons; black text |
| Muted text | #B3AAC9 | Observed frequent text/color; mapping proposed |
| Region / cashback | #23C299 / #84E916 | Observed palette; semantic roles proposed based on reference |
| Hover primary | #F0A613 | Observed color, hover mapping unverified |
| Focus / error / success | #63E3C2 / #EB002E / #23C299 | Observed palette, proposed roles; contrast-test in context |
| Search backdrop | rgba(0,0,0,.55) | Observed color, overlay mapping to verify |

Use `--radius-md` (5px) for standalone cards, panels and interactive controls, including buttons, icon buttons, inputs and search fields. Apply it in the owning component's base style. Keep artwork aligned to the enclosing surface's corners without clipping keyboard focus outlines. Full-width backgrounds keep flush edges. Circular controls, icons and decorative shapes keep their intended geometry. Enabled links and click controls use a pointer cursor, and editable text fields keep their text cursor. The audit observed small radii of 2, 3, 5 and 10px on ancillary elements. Use `150ms` as default motion, `100/200/250/300ms` where justified. `prefers-reduced-motion` must be respected. Tokens for shadows and focus are proposed unless linked to evidence.

## Typography and spacing

Measured family `metropolis, Arial, Helvetica, sans-serif`; loaded Metropolis 400, 600, 800. Computed 700 also appears, but a separate 700 face was not confirmed. Font files not supplied: use Arial fallback until a licensed Metropolis distribution is obtained and its license included. Do not copy fonts from the reference CDN. Prefer weights 400/600/800, allow 700 where reference uses it. Use rem units for text/spacing to support user zoom (default 16px root), preserving reference proportions. Base body 16px/400; heading 30px/700 on catalog, price 22px/800, compact labels 12px/800, buttons 15px/800. Proposed comfortable line-height 1.5 body, 1.25 heading, 1.2 compact; some reference labels are tighter. Maintain readable sizes; avoid 10px for essential controls.

Spacing values observed include 3, 5, 7, 8, 10, 15, 20, 30 and 40px. Keep a practical scale rather than forcing 4px or tokenizing every measurement. Use physical numeric names (`--space-20`) for primitives and semantic names for roles. Do not create a global token for one-off geometry.

## Layout

| Layout / control | Measured desktop target |
|---|---|
| Marketplace container | 1240px outer, 20px inline padding → 1200px content |
| Header | 147px overall; input height 55px, input font 19px/800, left padding 40px |
| Homepage cards | 224px wide in five-column grid, 20px gap |
| Store | 220px filter sidebar, 20px gap; 960px results; four 225px cards, 20px gap |
| Product (top-up reference only) | 830px information + 350px purchase panel + 20px gap; title 26px/700; tabs 50px |
| Cart | 635px items + 355px summary + 20px gap; 20px panel padding; 18px/800 headings |
| Auth | 380px form, padding 30px 40px, 300px inner width; 56px input; 88px/800 desktop welcome heading |
| Primary button | 35px marketplace, 36px auth, 10px inline padding, 15px/800, square in the reference |

Use three layouts: MarketplaceLayout, AuthLayout, CheckoutLayout. Preserve compact search access in auth/checkout to satisfy global search requirement. Responsive targets (proposed, not recovered original breakpoints): <600px store list with horizontal cards and filter drawer; 600–1023px adaptive grid with drawer; >=1024px sidebar when sufficient width; >=1200px desktop four store columns and five homepage cards. Mobile homepage may use horizontal overflow within intentional carousels, never whole-page overflow. Mobile cart stacks summary and item panels; auth form fits viewport with reduced welcome text. Provide 44px touch targets on mobile even where reference controls are smaller. Verify at 390, 768, 1440, 1920 and intermediate widths. Use container queries if beneficial, not mandatory.

Checkout pairs a compact illustrated quote with a clearly labelled simulated payment panel at 768px and wider. Below that width the quote precedes payment in one column. The summary keeps its heading while preparing the quote and places per-line amounts opposite product and seller information. The total uses `--color-checkout-amount`, which maps the existing mint palette to a checkout and orders amount role. Native payment radios retain yellow selection and a definite decline uses the existing error color. Uncertain confirmation uses a separate recovery notice and retry action.

Purchase Completed uses a mint checkmark and confirmation heading above the same historic order presentation as Order Details. Both pages offer an explicit activation-key reveal. My Orders shows up to three purchased line previews, a remaining-line count when needed, the total quantity, completed status and View order link. Artwork uses current local covers when available and the existing placeholder otherwise. The checkout arrangement, amount color mapping and breakpoint are Pixel Relay design decisions.

### Task 004 implementation choices

Pixel Relay uses the 1240px outer shell, 20px inline gutters, and 1200px content area. The desktop header content region follows the measured 147px target and the disabled desktop search field uses the measured 55px height and 19px type. Its visible label and availability text are project decisions. Below 54rem the search field moves onto its own row and uses a 44px height. The compact account and cart labels remain available to assistive technology when the visible labels collapse at 32rem. The header uses a single-column fallback at 22rem, and the introductory artwork stacks below its copy at 46rem. These thresholds were chosen for this implementation.

The wordmark, lightning mark, small control icons and controller illustration are original CSS and localized text. The PNG favicon was rasterized from the same mark and palette. The introductory panel uses the existing card surface, and the buttons and focus treatment use the established semantic colors. The typography keeps the Arial fallback. The enlarged headline and orbit geometry are local styles for the introductory shell. [Task 004 screenshots](screenshots/task-004/README.md)

The header navigation reserves the yellow bottom border for the exact route with `aria-current="page"`. Hover-capable devices use a text underline on inactive links, and keyboard focus uses the shared focus outline.

### Authenticated account disclosure

The authenticated Account disclosure uses a compact identity block above two full-width icon actions. The display name sits below a muted Signed in as label. Subtle separators, 5px corners and the shared focus outline distinguish the rows. The chevron follows the native disclosure's open state. At the single-column header breakpoint, the panel aligns with the actions row and stays within the available width.

## UI primitives and states

Build only as needed: Container, Button, IconButton, Input, Checkbox, Select, Badge, Tabs, Dialog/Drawer, Pagination, Skeleton, ErrorState, EmptyState. Use native HTML and accessible dialog behavior. ProductCard, OfferRow, SearchBox, FilterPanel, CartLine and OrderSummary are domain components, not generic primitives. Buttons support primary/secondary, hover, keyboard focus, disabled and loading; inputs support label, error, disabled, focus. Use actual `<button>`, `<label>`, `<input>`; keyboard escape and focus restore for overlays. Loading must preserve layout; errors must be recoverable. Prefer visible labels over placeholder-only controls.

Product cards use a dark surface, cover image, linked title, platform and region, price, optional discount and sold-out state. The product page adapts the 830px information and 350px purchase proportions within the 1200px content area. It stacks information, purchase and seller comparison on narrower screens. Seller rows show feedback, price and stock and use native radios. Their visual treatment is a project decision because the seller audit captured the store and the detail audit captured a top-up page. Search panel target is 550px desktop with keyboard support and responsive width. Checkout and order-success layouts remain planned.

### Product details visual refinement

The hero places the cover beside a larger title and compact platform, region and variant facts. A decorative layer uses the first supplied banner, falls back to the cover, and fades into the page surface. Failed decorative artwork gives way to the theme. The backdrop has no accessible name. The cover retains its own alt text and placeholder handling. The gradient, scale and compact fact layout are Pixel Relay design choices informed by the audit's top-up proportions.

Variant choices name the differentiating edition, gift-card value or subscription term alongside its platform and region. Where no extra characteristic applies, platform and region identify the variant. The current variant has an explicit text marker. Siblings link to their published product URLs. Native seller radios make the whole row selectable with an outline on keyboard focus. Status text identifies selected, selectable and unavailable rows alongside their visual treatments.

Purchase and seller comparison precede the description and technical information in document order. On narrow screens the purchase panel follows the variant choices. It leads with the selected offer price and shows a lower comparison price only when another offer costs less. A reference price must share the selected offer currency and exceed its price. The discount uses that selected price and rounds down. Descriptive copy remains plain text, with optional technical facts and artwork in separate sections. [Visual audit](VISUAL_AUDIT.md)

The product-detail breadcrumb navigation is visible from 40rem (640px at the default font size), matching the existing product hero breakpoint.

### Catalog and homepage implementation

ProductCard uses the same cover, metadata and price layout in every collection. It displays the server's price, comparable reference and discount, with a price-free unavailable state. Collections scroll horizontally on narrow screens and use an adaptive grid at larger widths. The catalog displays horizontal cards on mobile and four columns from 75rem.

Task 006 uses the 220px filter width, the existing panel surface and spacing, and a 64rem transition from a native mobile dialog to the sidebar. Price comes first with side-by-side Min and Max fields and full accessible names. Price entries accept a dot or comma and up to two fractional digits. A trailing separator remains editable until the amount is complete. Price validation spans both columns below the fields. Product type, platform, region, genre and availability follow, separated by subtle borders. Checkbox and radio changes commit immediately. Valid price changes commit after 500 ms or on Enter or blur. When filters are active, Clear all appears beside the heading as a yellow text action. The mobile dialog stays open during edits. The paired price fields and truncated groups use the catalog sidebar as a reference. [Eneba catalog](https://www.eneba.com/store/all)

Groups with more than eight available options offer local search and a disclosure showing the number hidden. Selected options take priority in the collapsed preview. Search temporarily displays matches from the complete group. Shorter groups display every option. Native checkboxes and availability radios use themed borders, yellow selection indicators and existing keyboard focus. The sort control uses the browser's native select with a themed picker where supported and a dark native fallback. Inputs and button-like controls use the existing 5px radius. [CSS-native select styling](https://developer.chrome.com/blog/a-customizable-select)

The header combobox aligns both popup edges to the input and uses the existing 5px radius. The trailing icon button clears the search and returns focus to the field. The suggestions scroll inside the panel with the scrollbar visually hidden and the active keyboard selection in view. View all results spans the panel below the list. The overlay and its accessible listbox interactions are project decisions.

An empty catalog centers a heading and supporting text inside the results column. An empty later page offers a link to the first page with the current criteria. Pagination appears on populated pages when a direction is available. The compact chevrons and yellow current-page indicator sit at the bottom of the flexible results column. [Polished catalog captures](screenshots/task-006-polish/README.md)

The hero uses the database's copy and original Neon Harbor artwork. The renderer links only to available catalog destinations. Omitted successful empty collections and visible failed-provider messages keep the page honest. The banner art and local placeholder are served by Vite. [Task 005 browser screenshots](screenshots/task-005/README.md)

Below the 64rem sidebar breakpoint, Catalog uses a shorter heading and places equal-width Filters and Sort controls on one row. Sort retains the platform's native selection interaction. A yellow filter count shows selected values, with one count for an active price range and one for non-default availability. The active area wraps removable chips below the toolbar and shows a yellow Clear all action only when needed. Reference labels come from the filter-options response. A missing reference still has a removable chip with its localized group name. The desktop sidebar retains its existing clear action.

### Shopping cart

The cart uses the measured 635px items and 355px summary proportions with a 20px gap where the viewport allows. Below 62rem it stacks the panels in reading order. Offer rows place artwork, product and seller details above compact quantity actions on narrow screens. Rows and summary reuse the panel surface and 5px radius. The yellow header badge counts selected units, and localized status text explains availability and price changes independently of color. Checkout remains visibly unavailable during the cart milestone.

Purchasable cards place the shared cart icon over the upper-right of the artwork in both card layouts. The action uses the yellow primary surface, existing 5px rounding and the 44px touch target. Confirmation briefly changes the icon to a checkmark and announces success. Errors appear next to the button. The button is independently keyboard-focusable from the product link.

Purchase controls show the selected offer's cart quantity separately from the available inventory. A card with all available units in the cart displays a disabled green checkmark and a quantity badge. Other limits have their own explanation. The cart row's accessible trash button uses the semantic danger color on hover.

## Asset and validation policy

Use original or permissively licensed demo art and icons; document attribution and font license. Do not embed original Eneba assets or screenshots in deployed UI without permission. Clearly identify educational demo. Screenshot baseline comes from our implementation; compare against reference audit locally. Test layout, keyboard/focus, zoom, reduced motion and text contrast. Exact breakpoints, hover/focus/disabled reference styles, standard game-key offers and payment/order pages are open reference checks, not blockers to building a documented MVP.
