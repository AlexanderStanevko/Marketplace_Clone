//go:build integration

package database_test

import (
	"context"
	"log/slog"
	"slices"
	"testing"
	"time"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/catalog"
	summaries "github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/catalog/infrastructure"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/checkout"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/homepage"
	homeapp "github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/homepage/application"
	content "github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/homepage/infrastructure"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/database/dbgen"
)

func TestHomepageDiscoverySurvivesInventoryDepletion(t *testing.T) {
	const slug = "canvas-workshop-global"
	f := newTestCheckout(t)
	seller := f.id(t, "INSERT INTO sellers (name) VALUES ('Homepage stock fixture') RETURNING id::text")
	offer := f.id(t, `INSERT INTO offers (product_id, seller_id, price_minor)
		SELECT id, $1, 1500 FROM products WHERE slug = $2 RETURNING id::text`, seller, slug)
	t.Cleanup(func() {
		ctx, cancel := context.WithTimeout(context.WithoutCancel(t.Context()), time.Second)
		defer cancel()
		if _, err := f.owner.Exec(ctx, "UPDATE offers SET status = 'INACTIVE' WHERE id = $1", offer); err != nil {
			t.Error(err)
		}
	})
	f.execute(t, `INSERT INTO digital_keys (offer_id, key_value)
		SELECT $1::uuid, 'SYNTHETIC-HOMEPAGE-' || $1::uuid::text || '-' || number
		FROM generate_series(1, 2) number`, offer)
	buyer := f.buyer(t, "homepage-stock")

	read := func(db dbgen.DBTX) map[homepage.SectionType]homepage.Section {
		t.Helper()
		q := dbgen.New(db)
		now := func() time.Time { return time.Date(2026, 12, 4, 0, 0, 0, 0, time.UTC) }
		service := homeapp.New(content.New(q), summaries.New(q), now, slog.Default(), 3*time.Second)
		sections, err := service.List(t.Context())
		if err != nil || len(sections) != 4 {
			t.Fatalf("unexpected homepage sections: %v", err)
		}
		byType := make(map[homepage.SectionType]homepage.Section, len(sections))
		for _, section := range sections {
			if section.Status != homepage.Ready {
				t.Fatalf("section %s became unavailable", section.Type)
			}
			byType[section.Type] = section
		}
		return byType
	}
	find := func(section homepage.Section) *catalog.ProductSummary {
		index := slices.IndexFunc(section.Products, func(product catalog.ProductSummary) bool {
			return product.Slug == slug
		})
		if index < 0 {
			return nil
		}
		return &section.Products[index]
	}
	assertStock := func(item *catalog.ProductSummary, quantity int64) {
		t.Helper()
		if item == nil {
			t.Fatal("published product disappeared")
		}
		if quantity == 0 {
			if item.Available() || item.Price != nil || item.LowestPricedOfferID != nil ||
				item.LowestPricedOfferAvailableQuantity != nil {
				t.Fatal("sold-out discovery item exposed purchasable pricing")
			}
			return
		}
		if !item.Available() || item.Price == nil || item.Price.AmountMinor != 1500 ||
			item.LowestPricedOfferID == nil || *item.LowestPricedOfferID != offer ||
			item.LowestPricedOfferAvailableQuantity == nil || *item.LowestPricedOfferAvailableQuantity != quantity {
			t.Fatalf("expected the available fixture offer with stock %d", quantity)
		}
	}

	stocked := read(f.runtime)
	assertStock(find(stocked[homepage.NewArrivals]), 2)
	if len(stocked[homepage.Deals].Products) == 0 {
		t.Fatal("fixture should start with qualifying deals")
	}
	for _, quantity := range []int64{1, 0} {
		f.add(t, buyer, offer, 1)
		input := checkout.Confirm{Token: f.quote(t, buyer).Token, Payment: checkout.Success}
		key := f.id(t, "SELECT gen_random_uuid()::text")
		result, err := f.service.Confirm(t.Context(), buyer, key, input)
		if err != nil || result.Order == nil {
			t.Fatalf("purchase with stock %d failed: %v", quantity+1, err)
		}
		sections := read(f.runtime)
		assertStock(find(sections[homepage.NewArrivals]), quantity)
		assertStock(find(sections[homepage.BestSellers]), quantity)
	}

	tx := isolatedTransaction(t, f.owner)
	if _, err := tx.Exec(t.Context(), "UPDATE digital_keys SET status = 'INVALID' WHERE status = 'AVAILABLE'"); err != nil {
		t.Fatal(err)
	}
	exhausted := read(tx)
	assertStock(find(exhausted[homepage.BestSellers]), 0)
	assertStock(find(exhausted[homepage.NewArrivals]), 0)
	if len(exhausted[homepage.Deals].Products) != 0 ||
		!slices.Equal(stocked[homepage.Hero].Banners, exhausted[homepage.Hero].Banners) {
		t.Fatal("exhausted inventory should empty Deals and leave banners intact")
	}

	if _, err := tx.Exec(t.Context(), "UPDATE products SET status = 'DRAFT' WHERE slug = $1", slug); err != nil {
		t.Fatal(err)
	}
	unpublished := read(tx)
	if find(unpublished[homepage.BestSellers]) != nil || find(unpublished[homepage.NewArrivals]) != nil {
		t.Fatal("unpublished product was exposed in discovery")
	}
}
