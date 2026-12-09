//go:build integration

package database_test

import (
	"reflect"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/catalog"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/catalog/application"
	adapter "github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/catalog/infrastructure"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/database/dbgen"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/tooling/dbverify"
)

func TestCatalogSearchRanksMatchesAndTreatsShortWildcardsLiterally(t *testing.T) {
	pool := testDatabase(t, 3*time.Second)
	tx := isolatedTransaction(t, pool)
	svc := application.New(adapter.New(dbgen.New(tx)))
	_, err := tx.Exec(t.Context(), `UPDATE products SET name = CASE slug
		WHEN 'neon-harbor-steam-global' THEN 'Aurora Relay'
		WHEN 'neon-harbor-console-europe' THEN 'Aurora Relay Deluxe'
		WHEN 'neon-harbor-expansion-steam-global' THEN 'The Aurora Relay'
		WHEN 'neon-harbor-steam-europe' THEN 'Aurorra Relai'
		WHEN 'orbit-eur-10-global' THEN '% Orbit'
		WHEN 'orbit-usd-50-north-america' THEN '_ Orbit'
		ELSE '\Orbit' END
		WHERE slug IN ('neon-harbor-steam-global', 'neon-harbor-console-europe', 'neon-harbor-expansion-steam-global',
			'neon-harbor-steam-europe', 'orbit-eur-10-global', 'orbit-usd-50-north-america', 'cloud-atlas-pass-three-months')`)
	if err != nil {
		t.Fatal(err)
	}

	for _, check := range []struct {
		query string
		names []string
	}{
		{"AURORA RELAY", []string{"Aurora Relay", "Aurora Relay Deluxe", "The Aurora Relay", "Aurorra Relai"}},
		{"Au", []string{"Aurorra Relai", "Aurora Relay", "Aurora Relay Deluxe"}},
		{"%", []string{"% Orbit"}},
		{"_", []string{"_ Orbit"}},
		{"\\", []string{"\\Orbit"}},
		{"xyzzy glorp", nil},
	} {
		t.Run(check.query, func(t *testing.T) {
			page := searchPage(t, svc, catalog.Criteria{Query: check.query}, 1, 48)
			var names []string
			for _, row := range page.Items {
				names = append(names, row.Name)
			}
			if len(check.query) <= 2 && len(check.names) > 1 {
				slices.Sort(names)
				slices.Sort(check.names)
			}
			if !reflect.DeepEqual(names, check.names) {
				t.Fatalf("order and matches = %v, want %v", names, check.names)
			}
		})
	}
}

func TestRestrictedCatalogSearchSharesRankingAndFilterSemantics(t *testing.T) {
	runtime := openIntegrationPool(t, dbverify.TestRuntimeURLEnv, 3*time.Second, 1)
	svc := application.New(adapter.New(dbgen.New(runtime)))
	query := catalog.Criteria{Query: "Neon Harbr"}

	suggestions, err := svc.Suggestions(t.Context(), query.Query)
	full := searchPage(t, svc, query, 1, 48)
	if err != nil || len(suggestions) != catalog.SuggestionLimit || len(full.Items) < catalog.SuggestionLimit ||
		!reflect.DeepEqual(suggestions, full.Items[:catalog.SuggestionLimit]) {
		t.Fatalf("suggestions differed from catalog relevance: %d suggestions, %d results, %v", len(suggestions), len(full.Items), err)
	}
	for _, item := range full.Items {
		if !strings.HasPrefix(item.CatalogItemSlug, "neon-harbor") {
			t.Fatalf("unrelated typo result %q", item.Name)
		}
	}
	left, right := searchPage(t, svc, query, 1, 3), searchPage(t, svc, query, 2, 3)
	if !left.HasNext || !reflect.DeepEqual(append(left.Items, right.Items...), full.Items[:6]) {
		t.Fatal("unchanged search yielded inconsistent pages")
	}

	minPrice, maxPrice := int64(1400), int64(1600)
	filtered := searchPage(t, svc, catalog.Criteria{
		Query: query.Query,
		Types: []catalog.ProductType{catalog.Game, catalog.DLC}, Platforms: []string{"steam", "console"},
		Regions: []string{"global"}, Genres: []string{"action", "adventure"},
		MinPrice: &minPrice, MaxPrice: &maxPrice, Availability: catalog.InStock,
	}, 1, 48)
	if !slices.ContainsFunc(filtered.Items, func(item catalog.ProductSummary) bool { return item.Slug == "neon-harbor-steam-global" }) {
		t.Fatal("matching product excluded by combined filters")
	}
	seen := map[string]bool{}
	for _, item := range filtered.Items {
		if seen[item.ID] || item.Region.Code != "global" || item.Price == nil ||
			item.Price.AmountMinor < minPrice || item.Price.AmountMinor > maxPrice {
			t.Fatalf("duplicate or nonmatching filter result: %s", item.Slug)
		}
		seen[item.ID] = true
	}
	options, err := svc.Filters(t.Context())
	if err != nil || len(options.Types) != 5 || len(options.Platforms) != 3 || len(options.Regions) != 3 ||
		len(options.Genres) < 2 || options.Platforms[0].Code != "console" {
		t.Fatalf("unexpected active filter references: %#v, %v", options, err)
	}
}

func TestCatalogSearchPricingMatchesLegacyPublicSummaries(t *testing.T) {
	runtime := openIntegrationPool(t, dbverify.TestRuntimeURLEnv, 3*time.Second, 1)
	svc := application.New(adapter.New(dbgen.New(runtime)))
	browse := searchPage(t, svc, catalog.Criteria{}, 1, 48)
	expected := make(map[string]catalog.ProductSummary, len(browse.Items))
	for _, item := range browse.Items {
		expected[item.ID] = item
	}

	for _, order := range []catalog.Sort{catalog.NameAsc, catalog.PriceAsc} {
		page := searchPage(t, svc, catalog.Criteria{Sort: order}, 1, 48)
		if len(page.Items) != len(expected) {
			t.Fatalf("sort %s changed product visibility", order)
		}
		for _, item := range page.Items {
			if !reflect.DeepEqual(expected[item.ID], item) {
				t.Fatalf("sort %s changed the public summary for %s", order, item.Slug)
			}
		}
	}

	var hidden, anonymous bool
	err := runtime.QueryRow(t.Context(), `
		SELECT EXISTS (SELECT FROM catalog_current_prices(ARRAY[
			'00000005-0000-4000-8000-000000000008',
			'00000005-0000-4000-8000-000000000010']::uuid[])),
			has_function_privilege('public', 'catalog_current_prices(uuid[])', 'EXECUTE')`).Scan(&hidden, &anonymous)
	if err != nil || hidden || anonymous {
		t.Fatalf("price helper leak: hidden=%t PUBLIC execution=%t: %v", hidden, anonymous, err)
	}
}

func searchPage(t *testing.T, svc *application.Service, criteria catalog.Criteria, page, size int) application.Page {
	t.Helper()
	result, err := svc.List(t.Context(), criteria, page, size)
	if err != nil {
		t.Fatal(err)
	}
	return result
}
