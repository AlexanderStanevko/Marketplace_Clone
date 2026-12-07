package transport

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/catalog"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/catalog/application"
)

type catalogStub func(context.Context, catalog.Criteria, int, int) (application.Page, error)

func (f catalogStub) List(ctx context.Context, criteria catalog.Criteria, page, size int) (application.Page, error) {
	return f(ctx, criteria, page, size)
}

func TestCatalogRejectsInvalidQueryBeforeReading(t *testing.T) {
	for _, raw := range []string{"page=0", "page=10001", "pageSize=49", "page=1&page=2", "page=", "page=-2", "page=%", "search=harbor", "page=1&", "pageSize=1;page=2"} {
		t.Run(raw, func(t *testing.T) {
			handler := Products(catalogStub(func(context.Context, catalog.Criteria, int, int) (application.Page, error) {
				t.Fatal("reader called for invalid query")
				return application.Page{}, nil
			}))
			recorder := httptest.NewRecorder()
			handler.ServeHTTP(recorder, httptest.NewRequest(http.MethodGet, ProductsPath+"?"+raw, nil))
			if recorder.Code != http.StatusBadRequest {
				t.Fatalf("status = %d", recorder.Code)
			}
		})
	}
}

func TestCatalogMapsUnavailableProductWithExplicitNullPrices(t *testing.T) {
	handler := Products(catalogStub(func(_ context.Context, _ catalog.Criteria, page, size int) (application.Page, error) {
		if page != application.DefaultPage || size != application.DefaultPageSize {
			t.Fatal("unexpected defaults")
		}
		return application.Page{Number: page, Size: size, Items: []catalog.ProductSummary{{ID: "variant"}}}, nil
	}))
	recorder := httptest.NewRecorder()
	handler.ServeHTTP(recorder, httptest.NewRequest(http.MethodGet, ProductsPath, nil))
	var body struct{ Items []map[string]any }
	if err := json.Unmarshal(recorder.Body.Bytes(), &body); err != nil || len(body.Items) != 1 {
		t.Fatal("unexpected payload", err)
	}
	item := body.Items[0]
	if item["available"] != false || item["price"] != nil || item["referencePrice"] != nil {
		t.Fatalf("unexpected summary %#v", item)
	}
	if _, ok := item["price"]; !ok {
		t.Fatal("price omitted")
	}
	if _, ok := item["keyValue"]; ok {
		t.Fatal("sensitive field exposed")
	}
}

func TestUnconfiguredCatalogUsesServiceUnavailable(t *testing.T) {
	recorder := httptest.NewRecorder()
	Products(nil).ServeHTTP(recorder, httptest.NewRequest(http.MethodGet, ProductsPath, nil))
	if recorder.Code != http.StatusServiceUnavailable {
		t.Fatalf("status = %d", recorder.Code)
	}
}
