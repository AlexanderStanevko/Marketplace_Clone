package transport

import (
	"context"
	"net/http"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/catalog"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/catalog/application"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/httpserver"
)

const (
	ProductsPath    = "/api/v1/products"
	FiltersPath     = ProductsPath + "/" + catalog.FiltersSlug
	SuggestionsPath = "/api/v1/search/suggestions"
)

type Lister interface {
	List(ctx context.Context, criteria catalog.Criteria, page, size int) (application.Page, error)
}

type Reader interface {
	Lister
	Suggestions(ctx context.Context, query string) ([]catalog.ProductSummary, error)
	Filters(ctx context.Context) (catalog.FilterOptions, error)
}

type pageResponse struct {
	Items    []ProductSummary `json:"items"`
	Page     int              `json:"page"`
	PageSize int              `json:"pageSize"`
	HasNext  bool             `json:"hasNext"`
}

func Products(list Lister) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		criteria, page, size, valid := readCatalog(r.URL.RawQuery)
		if !valid {
			httpserver.WriteError(w, httpserver.InvalidQuery)
			return
		}
		if list == nil {
			httpserver.WriteError(w, httpserver.ServiceUnavailable)
			return
		}
		result, err := list.List(r.Context(), criteria, page, size)
		if err != nil || r.Context().Err() != nil {
			httpserver.WriteError(w, httpserver.ServiceUnavailable)
			return
		}
		httpserver.WriteJSON(w, http.StatusOK, pageResponse{Items: ProductSummaries(result.Items), Page: result.Number, PageSize: result.Size, HasNext: result.HasNext})
	}
}

func Suggestions(reader Reader) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		values, ok := readQuery(r.URL.RawQuery)
		query, valid := catalog.NormalizeSearch(values.Get(searchParam))
		if !ok || !valid || (len(values) != 0 && (len(values) != 1 || len(values[searchParam]) != 1)) {
			httpserver.WriteError(w, httpserver.InvalidQuery)
			return
		}
		if reader == nil {
			httpserver.WriteError(w, httpserver.ServiceUnavailable)
			return
		}
		items, err := reader.Suggestions(r.Context(), query)
		if err != nil || r.Context().Err() != nil {
			httpserver.WriteError(w, httpserver.ServiceUnavailable)
			return
		}
		httpserver.WriteJSON(w, http.StatusOK, suggestionsResponse{Items: ProductSummaries(items)})
	}
}

func Filters(reader Reader) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if r.URL.RawQuery != "" {
			httpserver.WriteError(w, httpserver.InvalidQuery)
			return
		}
		if reader == nil {
			httpserver.WriteError(w, httpserver.ServiceUnavailable)
			return
		}
		options, err := reader.Filters(r.Context())
		if err != nil || r.Context().Err() != nil {
			httpserver.WriteError(w, httpserver.ServiceUnavailable)
			return
		}
		httpserver.WriteJSON(w, http.StatusOK, toFilters(options))
	}
}
