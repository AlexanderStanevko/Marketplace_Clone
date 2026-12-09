//go:build integration

package database_test

import (
	"context"
	"errors"
	"testing"
	"time"

	product "github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/catalog"
	catalog "github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/catalog/application"
	summaries "github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/catalog/infrastructure"
	home "github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/homepage"
	content "github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/homepage/infrastructure"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/database/dbgen"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/tooling/dbverify"
)

func TestMarketplaceCatalogPagesWithRestrictedRuntime(t *testing.T) {
	owner := testDatabase(t, 3*time.Second)
	runtime := openIntegrationPool(t, dbverify.TestRuntimeURLEnv, 3*time.Second, 1)
	expected, err := currentTestIdentity(t.Context(), owner)
	if err != nil {
		t.Fatal(err)
	}
	expected.role = "marketplace_verify_runtime"
	actual, err := currentTestIdentity(t.Context(), runtime)
	if err != nil || actual != expected {
		t.Fatal("wrong runtime identity")
	}
	service := catalog.New(summaries.New(dbgen.New(runtime)))

	first, err := service.List(t.Context(), product.Criteria{}, 1, catalog.DefaultPageSize)
	if err != nil {
		t.Fatal(err)
	}
	second, err := service.List(t.Context(), product.Criteria{}, 2, catalog.DefaultPageSize)
	if err != nil {
		t.Fatal(err)
	}
	if len(first.Items) != 12 || !first.HasNext || len(second.Items) != 8 || second.HasNext {
		t.Fatalf("unexpected page boundaries: %d and %d", len(first.Items), len(second.Items))
	}
	seen := map[string]bool{}
	for _, p := range append(first.Items, second.Items...) {
		if seen[p.ID] {
			t.Fatalf("duplicate product %s", p.ID)
		}
		seen[p.ID] = true
		switch p.Slug {
		case "neon-harbor-steam-global":
			if p.Price == nil || p.Price.AmountMinor != 1500 {
				t.Fatal("minimum eligible price changed")
			}
		case "canvas-workshop-global":
			if p.Available() || p.Price != nil || p.ReferencePrice != nil {
				t.Fatal("unavailable price was exposed")
			}
		case "quiet-signal-restricted", "quiet-signal-legacy", "foundry-notes-draft":
			t.Fatal("nonvisible product exposed")
		}
	}
	if first.Items[0].Slug != "canvas-workshop-global" {
		t.Fatal("incorrect default ordering")
	}
	empty, err := service.List(t.Context(), product.Criteria{}, 3, catalog.DefaultPageSize)
	if err != nil || len(empty.Items) != 0 || empty.HasNext {
		t.Fatal("empty page metadata incorrect")
	}

	reads := summaries.New(dbgen.New(runtime))
	now := time.Date(2026, 12, 4, 0, 0, 0, 0, time.UTC)
	best, err := reads.BestSellers(t.Context(), 1)
	if err != nil || len(best) > 1 {
		t.Fatalf("unexpected bestseller: %v", err)
	}
	deals, err := reads.Deals(t.Context(), 12)
	if err != nil || len(deals) < 2 || deals[0].DiscountPercent == nil {
		t.Fatalf("unexpected deals: %v", err)
	}
	arrivals, err := reads.NewArrivals(t.Context(), 2)
	if err != nil || len(arrivals) != 2 || arrivals[0].Slug != "canvas-workshop-global" || arrivals[0].Available() {
		t.Fatalf("unexpected arrivals: %v", err)
	}
	source := content.New(dbgen.New(runtime))
	configs, err := source.Sections(t.Context(), 4)
	if err != nil || len(configs) != 4 || configs[0].Type != home.Hero || configs[3].Type != home.NewArrivals {
		t.Fatalf("unexpected section configuration: %v", err)
	}
	banners, err := source.Banners(t.Context(), configs[0].ID, now, 1)
	if err != nil || len(banners) != 1 || banners[0].Title != "Discover Neon Harbor" {
		t.Fatalf("unexpected banner: %v", err)
	}
}

func TestCatalogPoolAcquisitionRespectsRequestDeadlineAndCancellation(t *testing.T) {
	pool := testDatabase(t, 3*time.Second)
	isolatedTransaction(t, pool)
	service := catalog.New(summaries.New(dbgen.New(pool)))
	timed, cancel := context.WithTimeout(t.Context(), 20*time.Millisecond)
	defer cancel()

	_, err := service.List(timed, product.Criteria{Query: "harbor"}, catalog.DefaultPage, catalog.DefaultPageSize)

	if !errors.Is(err, context.DeadlineExceeded) {
		t.Fatalf("pool wait error = %v, want deadline exceeded", err)
	}
	canceled, stop := context.WithCancel(t.Context())
	stop()

	_, err = service.Suggestions(canceled, "harbor")

	if !errors.Is(err, context.Canceled) {
		t.Fatalf("pool wait error = %v, want canceled", err)
	}
}

func TestHomepageBannerPublicationBoundsAndConfiguredOrder(t *testing.T) {
	pool := testDatabase(t, 3*time.Second)
	tx := isolatedTransaction(t, pool)
	now := time.Date(2026, 12, 4, 0, 0, 0, 0, time.UTC)
	source := content.New(dbgen.New(tx))
	_, err := tx.Exec(t.Context(), `UPDATE homepage_sections SET is_active=false WHERE code='deals'`)
	if err != nil {
		t.Fatal(err)
	}
	_, err = tx.Exec(t.Context(), `UPDATE homepage_sections SET sort_order=0 WHERE code='new-arrivals'`)
	if err != nil {
		t.Fatal(err)
	}
	configs, err := source.Sections(t.Context(), 4)
	if err != nil || len(configs) != 3 || configs[0].Type != home.NewArrivals || configs[1].Type != home.Hero {
		t.Fatal("active section ordering failed", err)
	}
	_, err = tx.Exec(t.Context(), `UPDATE banners SET starts_at=$1, ends_at=$2 WHERE sort_order=10`, now, now.Add(time.Hour))
	if err != nil {
		t.Fatal(err)
	}
	for _, test := range []struct {
		at    time.Time
		count int
	}{{now.Add(-time.Second), 0}, {now, 1}, {now.Add(time.Hour), 0}} {
		banners, err := source.Banners(t.Context(), configs[1].ID, test.at, 4)
		if err != nil || len(banners) != test.count {
			t.Fatalf("window at %s: %v, %d", test.at, err, len(banners))
		}
	}
}
