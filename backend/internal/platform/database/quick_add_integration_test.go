//go:build integration

package database_test

import (
	"context"
	"slices"
	"testing"
	"time"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/catalog"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/catalog/application"
	adapter "github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/catalog/infrastructure"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/database/dbgen"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/tooling/dbverify"
)

func TestQuickAddOfferFollowsDisplayedPriceAcrossCatalogProjections(t *testing.T) {
	const slug = "neon-harbor-steam-global"
	const first = "00000008-0000-4000-8000-000000000001"
	const second = "00000008-0000-4000-8000-000000000002"
	ctx := t.Context()
	tx := isolatedTransaction(t, testDatabase(t, 3*time.Second))
	q := dbgen.New(tx)
	summaries := adapter.New(q)
	svc := application.New(summaries)
	assertOffer := func(items []catalog.ProductSummary, want string, quantity int64) {
		t.Helper()
		index := slices.IndexFunc(items, func(item catalog.ProductSummary) bool { return item.Slug == slug })
		if index < 0 {
			t.Fatal("fixture variant missing from projection")
		}
		item := items[index]
		if item.Price == nil || item.Price.AmountMinor != 1500 ||
			item.LowestPricedOfferID == nil || *item.LowestPricedOfferID != want ||
			item.LowestPricedOfferAvailableQuantity == nil || *item.LowestPricedOfferAvailableQuantity != quantity {
			t.Fatalf("unexpected price and offer for %s: %+v", slug, item)
		}
	}

	if _, err := tx.Exec(ctx, "UPDATE offers SET price_minor = 1500 WHERE id = $1", second); err != nil {
		t.Fatal(err)
	}
	assertOffer(searchPage(t, svc, catalog.Criteria{}, 1, 48).Items, first, 2)
	assertOffer(searchPage(t, svc, catalog.Criteria{Sort: catalog.PriceAsc}, 1, 48).Items, first, 2)
	assertOffer(searchPage(t, svc, catalog.Criteria{Query: "Neon Harbor"}, 1, 48).Items, first, 2)
	suggestions, err := svc.Suggestions(ctx, "Neon Harbor Standard")
	if err != nil {
		t.Fatal(err)
	}
	assertOffer(suggestions, first, 2)
	for _, read := range []func(context.Context, int32) ([]catalog.ProductSummary, error){
		summaries.Deals, summaries.NewArrivals,
	} {
		items, err := read(ctx, 48)
		if err != nil {
			t.Fatal(err)
		}
		assertOffer(items, first, 2)
	}
	details, err := q.GetProductDetails(ctx, slug)
	if err != nil || details.PriceMinor != 1500 || details.LowestPricedOfferID.String() != first || details.AvailableQuantity != 2 {
		t.Fatalf("detail price and offer mismatch: %v", err)
	}
	if _, err = tx.Exec(ctx, "UPDATE offers SET status = 'INACTIVE' WHERE id = $1", first); err != nil {
		t.Fatal(err)
	}
	assertOffer(searchPage(t, svc, catalog.Criteria{}, 1, 48).Items, second, 1)
	if _, err = tx.Exec(ctx, "UPDATE offers SET status = 'INACTIVE' WHERE id = $1", second); err != nil {
		t.Fatal(err)
	}
	soldOut := searchPage(t, svc, catalog.Criteria{Query: "Neon Harbor"}, 1, 48).Items
	index := slices.IndexFunc(soldOut, func(item catalog.ProductSummary) bool { return item.Slug == slug })
	if index < 0 || soldOut[index].Available() || soldOut[index].LowestPricedOfferID != nil ||
		soldOut[index].LowestPricedOfferAvailableQuantity != nil {
		t.Fatal("sold-out variant exposed a price or selected offer")
	}
}

func TestPublicQuickAddPricingPreservesRestrictedRole(t *testing.T) {
	runtime := openIntegrationPool(t, dbverify.TestRuntimeURLEnv, 3*time.Second, 1)
	var hidden, anonymous bool
	err := runtime.QueryRow(t.Context(), `
		SELECT EXISTS (SELECT FROM catalog_current_offers(ARRAY[
			'00000005-0000-4000-8000-000000000008',
			'00000005-0000-4000-8000-000000000010']::uuid[])),
			has_function_privilege('public', 'catalog_current_offers(uuid[])', 'EXECUTE')`).Scan(&hidden, &anonymous)
	if err != nil || hidden || anonymous {
		t.Fatalf("quick-add helper leak: hidden=%t PUBLIC execution=%t: %v", hidden, anonymous, err)
	}
	_, err = runtime.Exec(t.Context(), "SELECT * FROM marketplace_lowest_offers WHERE false")
	assertPostgresError(t, err, "42501", "")
}
