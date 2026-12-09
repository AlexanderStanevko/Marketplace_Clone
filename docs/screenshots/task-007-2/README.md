# Task 007.2 product-details refinement

The generated captures are archived in Git. From the repository root, export this gallery as a ZIP with:

```bash
git archive --format=zip --output=task-007-2-screenshots.zip dbb36e8ddbe76df6ab530c56771a195bbb22c2654b823b414771e9601772ab0c docs/screenshots/task-007-2
```

The captures show the Neon Harbor Steam Global variant with its seeded offers. The decorative hero uses the existing cover. The current variant is marked in the selector, Aurora Keys is selected by default, and Quiet Terminal is sold out.

| Viewport width | Full-page capture |
|---:|---|
| 390px | Mobile (`390-product-details.png`) |
| 768px | Tablet (`768-product-details.png`) |
| 1440px | Desktop (`1440-product-details.png`) |
| 1920px | Wide desktop (`1920-product-details.png`) |

Captured in Chromium via Playwright against the Go API, disposable PostgreSQL seed and Vite preview. Each viewport is 900px tall. [Browser verification command](../../TESTING.md#task-007-product-details-verification)
