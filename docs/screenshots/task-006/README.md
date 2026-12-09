# Task 006 browser captures

The generated captures are archived in Git. From the repository root, export this gallery as a ZIP with:

```bash
git archive --format=zip --output=task-006-screenshots.zip dbb36e8ddbe76df6ab530c56771a195bbb22c2654b823b414771e9601772ab0c docs/screenshots/task-006
```

The captures show Pixel Relay with the synthetic PostgreSQL fixture and the live Go API through Vite. Each viewport is 900px tall. Browser emulation requested reduced motion.

| Width | Catalog | Additional state |
|---:|---|---|
| 390px | Catalog after a Steam filter (`390-catalog.png`) | Mobile filter dialog (`390-filter-panel.png`) · Typo suggestions (`390-suggestions.png`) |
| 768px | Tablet catalog after a Steam filter (`768-catalog.png`) | Mobile filter dialog |
| 1440px | Desktop catalog and sidebar (`1440-catalog.png`) | Typo suggestions (`1440-suggestions.png`) |
| 1920px | Wide desktop catalog (`1920-catalog.png`) | Centered marketplace container |

Use the [browser verification command](../../TESTING.md#task-006-catalog-search-verification) to run the catalog checks with the local demo fixture.
