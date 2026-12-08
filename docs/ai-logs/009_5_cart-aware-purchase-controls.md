# Task 009.5 — Cart-aware purchase controls and UI refinement

Source: native Codex session archive. User and assistant message text is reproduced in chronological order.

<!-- native-message:8341 -->

## User

> [!TIP]
> <external_ide_context># Context from my IDE setup:
>
> ## Active file: frontend/src/widgets/homepage-sections/HomepageSections.tsx
>
> ## Open tabs:
> - HomepageSections.tsx: frontend/src/widgets/homepage-sections/HomepageSections.tsx
> </external_ide_context>

<!-- native-message:8343 -->

## User

> [!TIP]
> # Task 009 — Cart-aware Purchase Controls & UI Refinement
>
> Correct the purchase-control behavior on Product Details and ProductCards.
>
> ## 1. Cart-aware availability
>
> The user reproduced the issue with both authenticated cart additions and ProductCard quick-add actions.
>
>
>
> The Add to cart control remains enabled even when the cart already contains the maximum currently available quantity of the selected offer. Repeated clicks produce CART_OFFER_UNAVAILABLE errors.
>
>
>
> Distinguish the following concepts:
>
> - Total available inventory for an offer.
> - Quantity of that specific offer already present in the current cart.
> - Remaining quantity that the buyer may additionally add.
> - Per-offer and aggregate cart limits.
>
> Derive remaining addable quantity from existing authoritative inventory information and canonical cart state.
>
>
>
> Do not reduce or reserve actual inventory when adding items to the cart.
>
> ## 2. Product Details
>
> - Preserve the actual inventory availability label.
> - Display the selected offer's current quantity in the cart, for example, "2 in your cart".
> - Keep Add to cart enabled only when additional quantity can be added.
> - Disable the action when available quantity or applicable cart limits have been reached.
> - Provide a concise localized explanation and retain View cart navigation.
> - Recalculate action availability when switching sellers, adding, removing or updating quantities, refreshing the page or changing accounts.
> - Distinguish sold-out offers from offers whose maximum available quantity is already in the buyer's cart.
>
> ## 3. ProductCard quick add
>
> Apply the same cart-aware rules to homepage, catalog and search ProductCards.
>
> - Yellow cart icon when additional units can be added.
> - Compact in-cart quantity indication when applicable.
> - Green checkmark state when the maximum available quantity is already in the cart.
> - Disable additional submission when the limit is reached.
> - Preserve keyboard accessibility and independent product navigation.
>
> Ensure the summary provides sufficient information about the exact offer used for quick add, including its available quantity where necessary.
>
>
>
> Derive the offer ID, displayed price and available quantity consistently from the same authoritative backend selection.
>
>
>
> Do not introduce individual Product Details requests or other per-card requests.
>
> ## 4. Cart removal icon
>
> Replace the X removal icon in cart rows with a recognizable trash-bin SVG icon.
>
>
>
> Preserve existing icon dimensions, accessible labels, keyboard focus and mobile touch targets. Use the existing semantic danger color for hover feedback.
>
>
>
> Do not introduce an icon library.
>
> ## 5. State consistency
>
> Reuse the existing guest and authenticated cart mechanisms.
>
>
>
> Do not duplicate cart state or introduce a separate global store.
>
>
>
> Distinguish known empty cart state from loading, unavailable or uncertain cart state.
>
>
>
> Ensure rejected additions preserve existing confirmed quantities, totals and header counts.
>
>
>
> Keep server-side availability validation mandatory because inventory can change concurrently.
>
>
>
> Do not silently substitute another seller.
>
>
>
> Preserve durable retries, idempotency, account isolation and cross-tab synchronization.
>
> ## 6. Logout and merge regression
>
> Preserve the approved behavior:
>
> - Successful guest-to-account merge clears the processed guest snapshot.
> - Logout hides the private account cart without deleting it from PostgreSQL.
> - Signing back into the same account restores its cart.
> - Another account cannot access the previous account's cart.
>
> Verify these behaviors rather than redesigning them.
>
> ## 7. Verification
>
> Test guest and authenticated users with one and multiple available keys.
>
>
>
> Verify repeated additions, exhausted addable quantity, multiple sellers, aggregate limits, reload, removal, account switching, stale inventory and rejected requests.
>
>
>
> Confirm that known unavailable additions are prevented without unnecessary API requests.
>
>
>
> Verify that no cart operation reserves or consumes digital keys.
>
>
>
> Run applicable quality gates, update the implementation report and preserve the available AI transcript.
>
>
>
> Keep the implementation focused and preserve all existing engineering conventions.
>
>
>
> Do not implement checkout or unrelated functionality.
>

<!-- native-message:8346 -->

## Assistant · progress

> [!IMPORTANT]
> I’ll trace how the purchase controls get stock and cart quantities, then update both controls to use the same addable-quantity rules. I’ll verify that the UI blocks known limits before sending a request.

<!-- native-message:8411 -->

## Assistant · progress

> [!IMPORTANT]
> The controls now use the same calculation for stock, the selected offer’s cart quantity, and the cart limits. I’m testing the distinction between sold out and all available units already in your cart, including how the controls respond after a removal or seller change.

<!-- native-message:8539 -->

## Assistant · progress

> [!IMPORTANT]
> The live tests confirmed that a cart at the stock limit sends no add request, and that a rejected stale offer leaves the confirmed cart intact. I’ve restarted your local backend with the updated inventory field. It uses the existing database schema.

<!-- native-message:8608 -->

## Assistant

> [!IMPORTANT]
> Product Details and Quick Add now stop accepting additions when the selected offer reaches its stock or cart limit. Product Details shows available stock and the quantity in your cart separately. Product cards show a quantity badge and a green checkmark when all available units are already in your cart. The cart’s remove button now uses a trash icon.
>
> Verified that blocked additions send no request, removing an item re-enables purchasing, and a rejected stale offer leaves the cart unchanged. Guest merge, account isolation, and cart restoration after signing back in also passed. Adding items does not reserve or consume inventory.
>
> All 68 frontend tests, the PostgreSQL race suite, and the Chromium regression suite passed. Your local backend is updated and running. No migration was required. [Implementation report](D:/Projects/Internship/Marketplace_Eneba/docs/IMPLEMENTATION_REPORT.md:635)
