# Task 009.4 — Enable Quick Add on the running local app

Source: native Codex session archive. User and assistant message text is reproduced in chronological order.

<!-- native-message:8234 -->

## User

> [!TIP]
> <external_ide_context># Context from my IDE setup:
>
> ## Active file: frontend/src/widgets/homepage-sections/HomepageSections.tsx
>
> ## Open tabs:
> - HomepageSections.tsx: frontend/src/widgets/homepage-sections/HomepageSections.tsx
> - CartIcon.types.ts: frontend/src/shared/ui/cart-icon/CartIcon.types.ts
> - CartIcon.tsx: frontend/src/shared/ui/cart-icon/CartIcon.tsx
> - shell.ts: frontend/src/shared/i18n/locales/en/shell.ts
> - MarketplaceHeader.tsx: frontend/src/widgets/marketplace-header/MarketplaceHeader.tsx
> </external_ide_context>

<!-- native-message:8235 -->

## User

> [!TIP]
> So right now all the items are back, and that's good, but here is the issue. I do not see any new button on the cart items that allows me to quickly add item into the cart. I can't say that you implemented it, because right now I don't see anything. So just please add the cart button for each cart item, like it was mentioned in the previous prompt. I mean in the previous previous, when we need to quickly add item into the cart, not to just dive deeper and only after, through the details, have the possibility to add it into the cart. No. We have to manage, add items from our catalog menu.
>

<!-- native-message:8238 -->

## Assistant · progress

> [!IMPORTANT]
> I’ll check the catalog in your running app and trace why the Quick Add buttons are missing. Then I’ll verify that clicking a card’s button adds its offer without opening product details.

<!-- native-message:8268 -->

## Assistant · progress

> [!IMPORTANT]
> I confirmed your local database is on migration 012 and the running API supplies no offer IDs. I’ll apply the forward migration and runtime grants, then verify the updated backend before switching the app to it.

<!-- native-message:8328 -->

## Assistant

> [!IMPORTANT]
> Quick Add is now live on your local app. I applied migration 013, updated the database grants, and restarted the backend. Your existing data was preserved.
>
> I verified that all 10 purchasable catalog cards show the yellow cart button. Clicking it added the displayed offer, updated the cart count, and kept me on the catalog page. Homepage and search cards show it too. Sold-out cards omit it.
