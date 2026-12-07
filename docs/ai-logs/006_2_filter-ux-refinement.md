# Task 006 — Filter UX Refinement

Source: native Codex session archive. User and assistant message text is reproduced in chronological order.

<!-- native-message:4184 -->

## User

> [!TIP]
> <external_ide_context># Context from my IDE setup:
>
> ## Open tabs:
> - README.md: backend/README.md
> - handler_test.go: backend/internal/modules/catalog/transport/handler_test.go
> - criteria.go: backend/internal/modules/catalog/criteria.go
> - .env: .env
> - .env.example: .env.example
> </external_ide_context>

<!-- native-message:4185 -->

## User

> [!TIP]
> # Task 006 — Filter UX Refinement
>
> Refine the existing catalog filtering interface using Eneba's catalog sidebar as a behavioral and visual reference.
>
>
>
> Preserve the current backend, database schema, API contracts, search implementation and all approved engineering standards.
>
> ## 1. Instant filtering
>
> - Remove Apply filters and Reset selections buttons.
> - Apply checkbox, radio and availability changes immediately.
> - Update the existing URL-backed criteria atomically and reset pagination to the first page.
> - Preserve search, sorting and unrelated filter values.
> - Reuse the existing TanStack Query and cancellation mechanism.
> - Remove redundant full-form draft state. Keep local draft state only where necessary for price inputs.
> - Remove filter-dependent component remounting that would reset focus, expanded lists or local option-search state.
> - Keep the mobile filter dialog open while filters are being changed.
>
> ## 2. Filter layout
>
> Use the following vertical order:
>
> 1. Price range.
> 2. Product type.
> 3. Platform.
> 4. Region.
> 5. Genre.
> 6. Availability.
>
> Place minimum and maximum price inputs side by side where space permits.
>
>
>
> Apply valid price changes automatically with a named 500 ms debounce. Support immediate commit on Enter or blur without duplicate requests. Invalid or crossed ranges must not trigger requests.
>
>
>
> Cancel pending price commits when the filters are cleared or browser navigation changes the committed criteria.
>
>
>
> Use subtle separators between filter groups.
>
> ## 3. Searchable and expandable filter groups
>
> For multi-select groups containing more than eight available options:
>
> - Display a compact search input within the group.
> - Initially display eight options.
> - Provide a localized “N more” control displaying the actual remaining option count.
> - Allow expansion and collapse using “Show less”.
> - Search across the complete option collection, including collapsed options.
> - Perform case-insensitive local option filtering without backend requests.
> - Preserve selected values when searching, expanding or collapsing.
> - Keep selected options visible and accessible when the list is collapsed.
>
> For groups with eight or fewer options, display all options without a search input or expansion control.
>
>
>
> Derive this behavior dynamically from backend-provided options.
>
>
>
> Keep the visible-option threshold separate from the existing maximum selected-filter limit.
>
>
>
> Reuse the existing FilterChoices component rather than duplicating this behavior for individual filter groups.
>
> ## 4. Clear all
>
> Remove the existing Clear active filters button from the catalog results toolbar.
>
>
>
> Add a compact “Clear all” text button next to the Filters heading in both desktop and mobile layouts.
>
> - Display it only when at least one filter is active.
> - Use the existing yellow primary-action semantic color for its text.
> - Do not use a filled yellow background.
> - Clear all filters in a single URL update.
> - Preserve the global search query, sorting and page size.
> - Reset pagination and local price drafts.
>
> Do not introduce active-filter chips above the catalog.
>
> ## 5. Control styling
>
> Replace the current unstyled browser checkbox appearance with controls consistent with the existing marketplace design system.
>
>
>
> Preserve native checkbox semantics, keyboard interaction, focus visibility and accessible labels.
>
>
>
> Replace the Availability native dropdown with a compact, consistently styled radio group:
>
> - All products.
> - In stock.
> - Sold out.
>
> Review the sorting dropdown for the same inconsistent browser-native popup appearance. If necessary, implement a minimal accessible themed selection control using existing or native browser capabilities.
>
>
>
> Avoid introducing a generic dropdown framework or a new dependency.
>
>
>
> Preserve the existing purple and yellow palette, CSS Modules, semantic tokens and 5px rounding for interactive controls.
>
> ## 6. Verification
>
> Verify:
>
> - Immediate filter application and cancellation of obsolete requests.
> - Rapid consecutive selections without losing previously selected values.
> - Price debounce and validation.
> - Filter search and expansion without API requests.
> - Groups containing 7, 8, 9 and significantly more options.
> - Conditional Clear all visibility.
> - Refresh and browser Back/Forward behavior.
> - Preservation of focus and expanded-list state.
> - Mobile dialog interaction.
> - No unnecessary duplicate requests.
> - Responsive layout and keyboard accessibility.
>
> Run all six existing frontend quality gates and update the implementation report and relevant design documentation.
>
>
>
> Keep this correction frontend-focused. Do not modify the database, add migrations, introduce dependencies or perform unrelated refactoring.
>
>
>
> Stop after completing this refinement.
>

<!-- native-message:4188 -->

## Assistant · progress

> [!IMPORTANT]
> I’ll inspect how the catalog commits filters to the URL and manages desktop and mobile state. Then I’ll replace the Apply flow with instant filtering and verify that rapid changes, price edits, and browser history preserve the right state.

<!-- native-message:4257 -->

## Assistant · progress

> [!IMPORTANT]
> The existing layout moved focus to the main landmark on every query-string change. That would interrupt keyboard filtering, so I’ve adjusted it to retain focus when a control inside the catalog stays mounted. Checkbox and radio changes now go straight to the URL, with price edits as the only local draft.

<!-- native-message:4405 -->

## Assistant · progress

> [!IMPORTANT]
> Browser testing caught a history edge case: Back could revive a price draft that Clear all had discarded. The draft now resets when navigation changes, and the Chromium check passes for clearing, Back navigation, request cancellation, and mobile dialog behavior.

<!-- native-message:4465 -->

## Assistant

> [!IMPORTANT]
> Catalog filters now apply immediately and reset pagination while preserving search, sort, and page size. Valid price edits apply after 500 ms or immediately on Enter or blur. Invalid ranges leave the results alone.
>
> Long filter groups now support local search and expansion, with selected options kept visible when collapsed. **Clear all** sits beside the Filters heading, and the mobile dialog stays open during edits. Checkboxes, availability radios, and the native sort picker use the marketplace theme.
>
> All six frontend quality gates passed, including 32 tests. Chromium checks with mocked HTTP passed at 390, 768, 1440, and 1920px, covering request cancellation, rapid selections, history, and keyboard focus.
>
> [Implementation report](/D:/Projects/Internship/Marketplace_Eneba/docs/IMPLEMENTATION_REPORT.md:433) · [AI transcript](/D:/Projects/Internship/Marketplace_Eneba/docs/ai-logs/006_2_filter-ux-refinement.md)
