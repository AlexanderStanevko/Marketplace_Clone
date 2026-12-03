# Reference audit provenance

Sources: `eneba-design-audit.zip` (automatic run) and `eneba-design-audit(1).zip` (both runs). The second archive includes the first, so do not sum both archives. `visual-evidence.json` is derived from the 17 unique `styles.json` files in the second archive. The original screenshots and third-party CSS are not redistributed in this package.

| Run (UTC) | Captures | Evidence |
|---|---:|---|
| 2026-12-02T09-54-07-472Z | 8 | Homepage and store at desktop/laptop/tablet/mobile |
| 2026-12-02T10-12-29-220Z | 9 | Top-up details, mislabeled seller offers, search, empty/populated cart, login/register, mobile details/cart |

17 successful captures, 3,337 component samples; zero reported extractor errors. Success means extraction completed, not that every intended UI state was correct. All reports have zero extracted root variables and media queries; CSSOM access was blocked for 2–6 sheets per capture. The first run includes cookie/region overlays. The actual mobile product viewport is 394×852, cart 440×956; directory names say 390×844. `seller-offers` URL is `/store/all`, not an offer detail; product details URL is Genshin Impact top-up, not a game key. No verified payment completion, hover/focus or exact media breakpoints. Do not equate style frequency with importance or original token names.

## Selected component evidence (computed values)

| Report | Sample selector (reference only) | Observations |
|---|---|---|
| desktop/homepage | body | background rgb(70,24,172), 16px/400 |
| desktop/homepage | header.h2DMqW | 1240×147px, 20px inline padding |
| desktop/homepage | div.pFaGHa.WpvaUk.ssdbYG | 224px wide, background rgb(31,10,77) |
| desktop/store | form.VXzVUi / button.Lj4up4 | 220px filter width; button background rgb(88,37,204) |
| desktop/store | div.pFaGHa.WpvaUk.ssdbYG | 225px card width, dark background |
| desktop/store | h1 | 30px / 700 |
| desktop/store | input.s0H2qC | 528×55px, 19px/800, 40px left padding |
| desktop/store | button.pr0yIU | 35px height, 15px/800, yellow background, 10px inline padding |
| cart-populated | div.xlPWRy / div.KhhS_c | 635px / 355px panels; 20px padding, rgb(53,17,131) |
| login | body.SbVwbv / div.tJn1qa | rgb(31,10,78) backdrop; 380px form, 30px/40px padding |
| login | input.EMDbpB | 300×56px, rgb(61,21,150), 14px/600 |
| login | h1.Gkyk2E | 88px/800 welcome heading |
| search-dropdown | div.ReactModal__Content.ReactModal__Content--after-open.d8Sliv | 550px wide, rgb(70,24,172) background |
| product-details | h1.ExdfjX / div.uErOIg | 26px/700 title; 350px purchase panel (top-up only) |

The selectors are evidence pointers, not code to reuse. Palette values in the starter CSS were checked against the aggregate RGB observations. Semantic roles, focus/hover behavior, breakpoints, line-height defaults and touch target sizes are proposed. Validate during implementation and update the token files rather than guessing component by component.
