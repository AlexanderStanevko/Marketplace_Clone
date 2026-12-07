package transport

import (
	"context"
	"net/http"
	"net/url"
	"strconv"
	"strings"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/catalog/application"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/httpserver"
)

const (
	ProductsPath  = "/api/v1/products"
	pageParam     = "page"
	pageSizeParam = "pageSize"
	maxQueryBytes = 256
)

type Lister interface {
	List(ctx context.Context, page, size int) (application.Page, error)
}

type pageResponse struct {
	Items    []ProductSummary `json:"items"`
	Page     int              `json:"page"`
	PageSize int              `json:"pageSize"`
	HasNext  bool             `json:"hasNext"`
}

func Products(list Lister) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		page, size, valid := pagination(r.URL.RawQuery)
		if !valid {
			httpserver.WriteError(w, httpserver.InvalidQuery)
			return
		}
		if list == nil {
			httpserver.WriteError(w, httpserver.ServiceUnavailable)
			return
		}
		result, err := list.List(r.Context(), page, size)
		if err != nil || r.Context().Err() != nil {
			httpserver.WriteError(w, httpserver.ServiceUnavailable)
			return
		}
		httpserver.WriteJSON(w, http.StatusOK, pageResponse{Items: ProductSummaries(result.Items), Page: result.Number, PageSize: result.Size, HasNext: result.HasNext})
	}
}

func pagination(raw string) (int, int, bool) {
	if len(raw) > maxQueryBytes {
		return 0, 0, false
	}
	values, err := url.ParseQuery(raw)
	if err != nil || (raw != "" && len(values) != strings.Count(raw, "&")+1) {
		return 0, 0, false
	}
	for key, list := range values {
		if len(list) != 1 || (key != pageParam && key != pageSizeParam) {
			return 0, 0, false
		}
	}
	page, pageOK := queryInteger(values, pageParam, application.DefaultPage, application.MaxPage)
	size, sizeOK := queryInteger(values, pageSizeParam, application.DefaultPageSize, application.MaxPageSize)
	return page, size, pageOK && sizeOK
}

func queryInteger(values url.Values, key string, fallback, maximum int) (int, bool) {
	if !values.Has(key) {
		return fallback, true
	}
	raw := values.Get(key)
	value, err := strconv.Atoi(raw)
	return value, err == nil && strings.Trim(raw, "0123456789") == "" && value >= 1 && value <= maximum
}
