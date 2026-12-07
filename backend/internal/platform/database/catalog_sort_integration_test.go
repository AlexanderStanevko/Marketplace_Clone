//go:build integration

package database_test

import (
	"cmp"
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

func TestCatalogSortsBeforePaginationAndKeepsUnavailablePricesLast(t *testing.T) {
	runtime := openIntegrationPool(t, dbverify.TestRuntimeURLEnv, 3*time.Second, 1)
	service := application.New(adapter.New(dbgen.New(runtime)))
	for _, sort := range []catalog.Sort{catalog.PriceAsc, catalog.PriceDesc, catalog.NameAsc, catalog.NameDesc} {
		t.Run(string(sort), func(t *testing.T) {
			criteria := catalog.Criteria{Sort: sort}

			full := searchPage(t, service, criteria, 1, 48)
			first := searchPage(t, service, criteria, 1, 6)
			second := searchPage(t, service, criteria, 2, 6)

			if len(full.Items) != 20 || !first.HasNext || !second.HasNext {
				t.Fatal("unexpected fixture/pagination length")
			}
			if !slices.EqualFunc(append(first.Items, second.Items...), full.Items[:12], func(a, b catalog.ProductSummary) bool {
				return a.ID == b.ID
			}) {
				t.Fatal("pages did not follow globally sorted order")
			}
			if !slices.IsSortedFunc(full.Items, func(a, b catalog.ProductSummary) int { return compareSummaries(a, b, sort) }) {
				t.Fatal("unexpected name/price order, null placement or ID tie-breaker")
			}
			if (sort == catalog.PriceAsc || sort == catalog.PriceDesc) && full.Items[len(full.Items)-1].Price != nil {
				t.Fatal("fixture did not exercise unavailable prices")
			}
		})
	}
	explicitNewest := searchPage(t, service, catalog.Criteria{Sort: catalog.Newest}, 1, 48)
	defaultNewest := searchPage(t, service, catalog.Criteria{Sort: catalog.Relevance}, 1, 48)
	if !slices.EqualFunc(explicitNewest.Items, defaultNewest.Items, func(a, b catalog.ProductSummary) bool { return a.ID == b.ID }) {
		t.Fatal("empty explicit relevance did not fall back to newest")
	}
	for _, mode := range []catalog.Availability{catalog.InStock, catalog.SoldOut} {
		page := searchPage(t, service, catalog.Criteria{Availability: mode}, 1, 48)
		if len(page.Items) == 0 {
			t.Fatalf("no results for %s", mode)
		}
		for _, item := range page.Items {
			if item.Available() != (mode == catalog.InStock) {
				t.Fatalf("incorrect availability for %s", item.Slug)
			}
		}
	}
}

func compareSummaries(a, b catalog.ProductSummary, sort catalog.Sort) int {
	var comparison int
	switch sort {
	case catalog.NameAsc, catalog.NameDesc:
		comparison = cmp.Compare(strings.ToLower(a.Name), strings.ToLower(b.Name))
	case catalog.PriceAsc, catalog.PriceDesc:
		if a.Price == nil && b.Price != nil {
			return 1
		}
		if a.Price != nil && b.Price == nil {
			return -1
		}
		if a.Price != nil {
			comparison = cmp.Compare(a.Price.AmountMinor, b.Price.AmountMinor)
		}
	}
	if comparison == 0 {
		return cmp.Compare(b.ID, a.ID)
	}
	if sort == catalog.PriceDesc || sort == catalog.NameDesc {
		return -comparison
	}
	return comparison
}
