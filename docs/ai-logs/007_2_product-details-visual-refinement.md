# Task 007.2 — Product Details Visual Refinement

Source: native Codex session archive. User and assistant message text is reproduced in chronological order.

<!-- native-message:5857 -->

## User

> [!TIP]
> <external_ide_context># Context from my IDE setup:
>
> ## Active file: frontend/src/pages/product-detail/OfferList.tsx
>
> ## Open tabs:
> - OfferList.tsx: frontend/src/pages/product-detail/OfferList.tsx
> - verify-catalog-browser.mjs: frontend/scripts/verify-catalog-browser.mjs
> - product.ts: frontend/src/shared/i18n/locales/en/product.ts
> - artwork-path.ts: frontend/src/shared/ui/artwork/artwork-path.ts
> - ProductDetailPage.module.css: frontend/src/pages/product-detail/ProductDetailPage.module.css
> </external_ide_context>

<!-- native-message:5858 -->

## User

> [!TIP]
> \# Task 007.2 — Product Details Visual Refinement\
> \
> Refine the existing product-details page into a polished marketplace product page using the current Eneba visual audit, Pixel Relay design system and existing product data.\
> \
> The current backend implementation, API contracts, database schema, pricing rules and offer-selection behavior must remain intact.\
> \
> \## 1. Product hero\
> \
> \- Introduce a visually richer product hero using existing product artwork as a decorative background.\
> \- Prefer existing BANNER artwork where available and fall back to the product cover or ordinary themed background.\
> \- Use subtle darkening, optional blur and a smooth transition into the existing marketplace background.\
> \- Preserve text readability and accessible contrast.\
> \- Remove the unnecessary empty area underneath the product cover.\
> \- Give the product title a stronger visual hierarchy.\
> \- Present platform, region and edition as compact, clearly distinguishable elements.\
> \- Use small, consistent icons where they improve comprehension.\
> \- Move secondary metadata into the lower product-information section.\
> \
> Do not introduce new assets, external image URLs or database fields solely for the decorative background.\
> \
> \## 2. Variant presentation\
> \
> Replace the existing bulky variant cards with compact, consistently styled variant selectors.\
> \
> \- Avoid repeating the complete product name in every variant.\
> \- Display the actual distinguishing characteristics: platform, region, edition, denomination or subscription duration.\
> \- Include the current product variant and clearly indicate its selected state.\
> \- Preserve actual product links and keyboard navigation.\
> \- Do not generate nonexistent combinations.\
> \- Retain the existing truncation disclosure.\
> \
> \## 3. Purchase panel\
> \
> Improve the panel's visual hierarchy and contrast.\
> \
> \- Make the selected offer price the primary visual element.\
> \- Avoid displaying the same minimum and selected prices twice.\
> \- Show a separate minimum-price indication only when it provides meaningful additional information.\
> \- Display the selected seller's name, feedback and availability.\
> \- Show reference price and discount only when valid for the selected offer.\
> \- Use consistent typography, spacing and semantic availability colors.\
> \- Keep the Add to cart control disabled until the cart milestone.\
> \- Preserve an honest, compact explanation of its unavailable state.\
> \
> Do not simulate cart behavior.\
> \
> \## 4. Seller comparison\
> \
> Move seller comparison closer to the main product and purchase information.\
> \
> Refine the seller rows:\
> \
> \- Compact decorative seller icon.\
> \- Clearly visible seller name and feedback.\
> \- Prominent offer price.\
> \- Explicit stock or sold-out status.\
> \- Themed Select, Selected and Unavailable visual states.\
> \- Clear selected-row highlighting.\
> \- Consistent hover, keyboard focus and disabled styling.\
> \
> Preserve native accessible radio semantics and make the relevant row selectable without introducing duplicate interactive controls.\
> \
> Do not fabricate seller logos, verification badges, ratings or commercial claims.\
> \
> Ensure that selecting an offer continues to update the purchase panel using its actual offer ID.\
> \
> \## 5. Product description and metadata\
> \
> Move descriptive and secondary technical information below the main commercial content.\
> \
> Use a clean responsive characteristics grid or definition list.\
> \
> Show only characteristics applicable to the current product type.\
> \
> Keep descriptive content as safely rendered plain text.\
> \
> \## 6. Responsive layout\
> \
> Preserve the established desktop content width and approximate information/purchase-panel proportions.\
> \
> Recommended mobile content order:\
> \
> 1\. Product artwork and title.\
> 2\. Key product characteristics.\
> 3\. Variant selection.\
> 4\. Purchase panel.\
> 5\. Seller comparison.\
> 6\. Product description.\
> 7\. Additional characteristics and artwork.\
> \
> Keep the purchase information reasonably close to the top of the mobile page.\
> \
> Maintain meaningful document and keyboard navigation order.\
> \
> Avoid unnecessary vertical space, horizontal overflow, fixed positioning and speculative sticky components.\
> \
> \## 7. Engineering conventions\
> \
> All approved engineering standards remain mandatory.\
> \
> Preserve FSD, CSS Modules, semantic design tokens, typed localization, dedicated type files, 5px interactive-control rounding and the existing dependency baseline.\
> \
> Use small, meaningful component boundaries.\
> \
> The current ProductDetailPage.module.css is already close to the 150-line limit. Distribute new styles among their actual component owners where appropriate.\
> \
> Do not introduce a generic UI framework, gallery engine, additional state-management system or unrelated refactoring.\
> \
> \## 8. Verification\
> \
> Verify:\
> \
> \- All five product types.\
> \- Desktop, tablet and mobile layouts.\
> \- Long product and seller names.\
> \- Missing or failed artwork.\
> \- Current variant highlighting and navigation.\
> \- Default and explicit offer selection.\
> \- Selected-offer pricing and discounts.\
> \- Sold-out and missing-offer states.\
> \- Selection preservation during background refresh.\
> \- Keyboard navigation and visible focus.\
> \- Absence of additional API requests.\
> \
> Run all six frontend quality gates and the applicable browser regression checks.\
> \
> Capture updated screenshots at 390, 768, 1440 and 1920px.\
> \
> Update DESIGN_SYSTEM.md and IMPLEMENTATION_REPORT.md with the relevant visual decisions. Preserve the available AI transcript.\
> \
> Do not change backend functionality, database migrations, dependencies or API contracts.\
> \
> Stop after completing this visual refinement.
>

<!-- native-message:5861 -->

## Assistant · progress

> [!IMPORTANT]
> I’ll review the visual audit, design tokens and current detail page, then refine the layout and seller presentation. I’ll verify the changes against the existing API and capture all four requested widths.

<!-- native-message:5948 -->

## Assistant · progress

> [!IMPORTANT]
> The new layout puts the purchase panel and seller comparison ahead of the description. I’ve kept the existing offer-selection state and added a price comparison that uses the selected offer’s actual price, so its discount can differ from the default offer’s.

<!-- native-message:6046 -->

## Assistant · progress

> [!IMPORTANT]
> The live browser checks passed for all five product types, including arrow-key seller selection, artwork fallback and repricing during refresh. I reviewed the desktop and mobile captures, tightened the desktop variant grid, and am regenerating the screenshots.

<!-- native-message:6128 -->

## Assistant

> [!IMPORTANT]
> Implemented Task 007.2. The product page now uses existing artwork for the hero, shows compact variant choices with a clear current state, and places seller comparison ahead of the description. The purchase panel leads with the selected offer’s price and shows a lower comparison price or discount only when applicable. Seller rows retain native keyboard selection. Add to cart remains disabled.
>
> All six frontend quality checks passed, including 44 tests and the production build. Live Chromium checks covered all five product types, artwork fallback, seller selection during refresh, and catalog and search regression. A fresh detail navigation made one API request, and changing sellers made none.
>
> [Screenshots at 390, 768, 1440 and 1920px](/D:/Projects/Internship/Marketplace_Eneba/docs/screenshots/task-007-2/README.md) · [Implementation report](/D:/Projects/Internship/Marketplace_Eneba/docs/IMPLEMENTATION_REPORT.md:513) · [AI transcript](/D:/Projects/Internship/Marketplace_Eneba/docs/ai-logs/007_2_product-details-visual-refinement.md)
