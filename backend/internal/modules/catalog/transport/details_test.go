package transport

import (
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/catalog"
)

type readDetailsFunc func(context.Context, string) (catalog.ProductDetails, error)

func (read readDetailsFunc) ProductDetails(ctx context.Context, slug string) (catalog.ProductDetails, error) {
	return read(ctx, slug)
}

func TestProductDetailsValidatesSlugAndMapsPublicErrors(t *testing.T) {
	for _, tt := range []struct {
		path   string
		err    error
		status int
		body   string
		calls  bool
	}{
		{"/public-variant", nil, http.StatusOK, `"offers":[]`, true},
		{"/" + strings.Repeat("a", 181), nil, http.StatusBadRequest, "INVALID_QUERY", false},
		{"/bad--slug", nil, http.StatusBadRequest, "INVALID_QUERY", false},
		{"/Uppercase", nil, http.StatusBadRequest, "INVALID_QUERY", false},
		{"/encoded%2Fslash", nil, http.StatusBadRequest, "INVALID_QUERY", false},
		{"/public-variant?unexpected=1", nil, http.StatusBadRequest, "INVALID_QUERY", false},
		{"/filters", nil, http.StatusNotFound, "NOT_FOUND", false},
		{"/missing", catalog.ErrProductNotFound, http.StatusNotFound, "NOT_FOUND", true},
		{"/public-variant", catalog.ErrDetailsUnavailable, http.StatusServiceUnavailable, "SERVICE_UNAVAILABLE", true},
		{"/public-variant", errors.New("private diagnostic"), http.StatusInternalServerError, "INTERNAL_ERROR", true},
	} {
		t.Run(tt.path+"/"+tt.body, func(t *testing.T) {
			called := false
			mux := http.NewServeMux()
			mux.Handle("GET "+ProductPath, Product(readDetailsFunc(func(_ context.Context, slug string) (catalog.ProductDetails, error) {
				called = true
				if slug != strings.TrimPrefix(tt.path, "/") {
					t.Errorf("unexpected slug %q", slug)
				}
				return catalog.ProductDetails{}, tt.err
			})))
			recorder := httptest.NewRecorder()

			mux.ServeHTTP(recorder, httptest.NewRequest(http.MethodGet, ProductsPath+tt.path, nil))

			body := recorder.Body.String()
			if recorder.Code != tt.status || called != tt.calls || !strings.Contains(body, tt.body) || strings.Contains(body, "private diagnostic") {
				t.Fatalf("status=%d, reader called=%v, body=%s", recorder.Code, called, body)
			}
		})
	}
}

func TestOfferFeedbackUsesNullableRoundedPercent(t *testing.T) {
	result := detailsDTO(catalog.ProductDetails{Offers: []catalog.Offer{
		{Seller: catalog.Seller{}},
		{Seller: catalog.Seller{PositiveFeedback: 25, TotalFeedback: 27}, AvailableQuantity: 2},
	}})

	if result.Offers[0].Seller.PositivePercent != nil || result.Offers[0].Purchasable ||
		result.Offers[1].Seller.PositivePercent == nil || *result.Offers[1].Seller.PositivePercent != 93 || !result.Offers[1].Purchasable {
		t.Fatalf("unexpected offer projections %+v", result.Offers)
	}
}
