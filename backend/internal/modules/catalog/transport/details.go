package transport

import (
	"context"
	"errors"
	"net/http"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/catalog"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/httpserver"
)

const (
	productSlugParam = "slug"
	ProductPath      = ProductsPath + "/{" + productSlugParam + "}"
)

type DetailReader interface {
	ProductDetails(context.Context, string) (catalog.ProductDetails, error)
}

func Product(reader DetailReader) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		slug := r.PathValue(productSlugParam)
		if !catalog.ValidSlug(slug) || r.URL.RawQuery != "" {
			httpserver.WriteError(w, httpserver.InvalidQuery)
			return
		}
		if slug == catalog.FiltersSlug {
			httpserver.WriteError(w, httpserver.NotFound)
			return
		}
		if reader == nil {
			httpserver.WriteError(w, httpserver.ServiceUnavailable)
			return
		}
		result, err := reader.ProductDetails(r.Context(), slug)
		switch {
		case r.Context().Err() != nil || errors.Is(err, catalog.ErrDetailsUnavailable):
			httpserver.WriteError(w, httpserver.ServiceUnavailable)
		case errors.Is(err, catalog.ErrProductNotFound):
			httpserver.WriteError(w, httpserver.NotFound)
		case err != nil:
			httpserver.WriteError(w, httpserver.InternalError)
		default:
			httpserver.WriteJSON(w, http.StatusOK, detailsDTO(result))
		}
	}
}
