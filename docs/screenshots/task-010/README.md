# Task 010 browser captures

The generated captures are archived in Git. From the repository root, export this gallery as a ZIP with:

```bash
git archive --format=zip --output=task-010-screenshots.zip dbb36e8ddbe76df6ab530c56771a195bbb22c2654b823b414771e9601772ab0c docs/screenshots/task-010
```

Chromium captured the checkout quote and order details using the production frontend build, the Go API and a disposable PostgreSQL 18 fixture. The order screenshots were captured before revealing any synthetic activation keys.

| Viewport | Checkout | Order details |
|---|---|---|
| 390px | Checkout (`checkout-390.png`) | Order details (`order-details-390.png`) |
| 768px | Checkout (`checkout-768.png`) | Order details (`order-details-768.png`) |
| 1440px | Checkout (`checkout-1440.png`) | Order details (`order-details-1440.png`) |
| 1920px | Checkout (`checkout-1920.png`) | Order details (`order-details-1920.png`) |
