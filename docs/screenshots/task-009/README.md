# Task 009 shopping cart

The generated captures are archived in Git. From the repository root, export this gallery as a ZIP with:

```bash
git archive --format=zip --output=task-009-screenshots.zip dbb36e8ddbe76df6ab530c56771a195bbb22c2654b823b414771e9601772ab0c docs/screenshots/task-009
```

These Chromium captures show a populated account cart with two offers for the same product. The browser restored the first offer by replaying the guest merge, then added the second offer from Product Details. The live Go API and disposable PostgreSQL supplied current prices and stock.

- 390px mobile (`cart-390.png`)
- 768px tablet (`cart-768.png`)
- 1440px desktop (`cart-1440.png`)
- 1920px desktop (`cart-1920.png`)

[Verification command](../../TESTING.md#task-009-shopping-cart)
