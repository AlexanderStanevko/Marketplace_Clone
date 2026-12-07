package transport

import (
	"net/http"
	"net/http/httptest"
	"net/url"
	"reflect"
	"strings"
	"testing"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/catalog"
)

func TestCatalogNormalizesUnicodeAndDeduplicatesRepeatableDimensions(t *testing.T) {
	raw := url.Values{
		"q": {" \u2003Žaidimas\t 100% _ \\ "}, "platform": {"steam", "console", "steam"},
		"genre": {"strategy", "action"}, "type": {"GAME", "DLC"}, "minPrice": {"0"},
		"maxPrice": {"1000000000"}, "sort": {"price-desc"}, "availability": {"in-stock"},
		"page": {"3"}, "pageSize": {"8"},
	}.Encode()

	criteria, page, size, ok := readCatalog(raw)

	if !ok || page != 3 || size != 8 || criteria.Query != "Žaidimas 100% _ \\" ||
		criteria.Sort != catalog.PriceDesc || criteria.Availability != catalog.InStock ||
		criteria.MinPrice == nil || *criteria.MinPrice != 0 || criteria.MaxPrice == nil || *criteria.MaxPrice != catalog.MaxMoneyMinor ||
		!reflect.DeepEqual(criteria.Platforms, []string{"console", "steam"}) ||
		!reflect.DeepEqual(criteria.Genres, []string{"action", "strategy"}) ||
		!reflect.DeepEqual(criteria.Types, []catalog.ProductType{catalog.DLC, catalog.Game}) {
		t.Fatalf("unexpected normalized request: %#v %d %d %t", criteria, page, size, ok)
	}
}

func TestCatalogRejectsInvalidSearchAndFilters(t *testing.T) {
	tests := map[string]string{
		"invalid UTF-8": "q=%FF", "NUL": "q=hello%00world", "oversized search": "q=" + strings.Repeat("a", 101),
		"oversized URL": "q=" + strings.Repeat("+", maxQueryBytes), "empty pair": "q=test&&page=1",
		"duplicate query": "q=a&q=b", "duplicate order": "sort=newest&sort=relevance",
		"encoded duplicate page": "page=1&%70age=2", "unsupported type": "type=BOOK", "unsupported sort": "sort=unknown",
		"unsupported availability": "availability=all-products", "unsupported key": "filter=foo",
		"invalid code": "platform=Not-a-code", "empty filter": "genre=", "long code": "region=" + strings.Repeat("a", 51),
		"too many repeated values": strings.Repeat("region=global&", catalog.MaxFilterValues) + "region=global",
		"decimal price":            "minPrice=1.5", "negative price": "minPrice=-1", "excess price": "maxPrice=1000000001",
		"inverted price range": "minPrice=15&maxPrice=14", "duplicate price": "maxPrice=10&maxPrice=10",
	}
	for name, query := range tests {
		t.Run(name, func(t *testing.T) {
			_, _, _, ok := readCatalog(query)
			if ok {
				t.Fatal("invalid catalog input was accepted")
			}
		})
	}
}

func TestSuggestionsAndFiltersHaveIndependentQueryAllowlists(t *testing.T) {
	for _, invalid := range []string{"platform=steam", "q=one&q=two", "q=%FF", "q=a&page=2"} {
		recorder := httptest.NewRecorder()
		Suggestions(nil).ServeHTTP(recorder, httptest.NewRequest(http.MethodGet, SuggestionsPath+"?"+invalid, nil))
		if recorder.Code != http.StatusBadRequest {
			t.Errorf("suggestions accepted %q: %d", invalid, recorder.Code)
		}
	}
	recorder := httptest.NewRecorder()
	Filters(nil).ServeHTTP(recorder, httptest.NewRequest(http.MethodGet, FiltersPath+"?q=harbor", nil))
	if recorder.Code != http.StatusBadRequest {
		t.Fatalf("filter options unexpectedly accepted parameters: %d", recorder.Code)
	}
}
