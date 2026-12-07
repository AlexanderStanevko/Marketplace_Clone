package main

import (
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/catalog"
	productHTTP "github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/catalog/transport"
)

func TestMarketplaceDeadlinePropagatesToRequestWork(t *testing.T) {
	tests := []struct {
		name        string
		budget      time.Duration
		cancelEarly bool
		want        error
	}{
		{"request budget", 15 * time.Millisecond, false, context.DeadlineExceeded},
		{"caller cancellation", time.Second, true, context.Canceled},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			parent, cancel := context.WithCancel(t.Context())
			defer cancel()
			request := httptest.NewRequestWithContext(parent, http.MethodGet, "/", nil)
			var actual error
			handler := withMarketplaceDeadline(tt.budget, func(_ http.ResponseWriter, r *http.Request) {
				if deadline, ok := r.Context().Deadline(); !ok || time.Until(deadline) > tt.budget {
					t.Fatal("request did not receive the bounded deadline")
				}
				if tt.cancelEarly {
					cancel()
				}
				<-r.Context().Done()
				actual = r.Context().Err()
			})

			handler.ServeHTTP(httptest.NewRecorder(), request)

			if !errors.Is(actual, tt.want) {
				t.Fatalf("context error = %v, want %v", actual, tt.want)
			}
		})
	}
}

type blockedDetailReader struct{ observed error }

func (reader *blockedDetailReader) ProductDetails(ctx context.Context, _ string) (catalog.ProductDetails, error) {
	<-ctx.Done()
	reader.observed = ctx.Err()
	return catalog.ProductDetails{}, ctx.Err()
}

func TestDetailRouteUsesReadDeadlineWithoutCapturingOtherCatalogRoutes(t *testing.T) {
	reader := &blockedDetailReader{}
	mux := http.NewServeMux()
	marketplaceRoutes(nil, reader, 15*time.Millisecond, nil)(mux)

	for _, path := range []string{productHTTP.ProductsPath, productHTTP.FiltersPath, productHTTP.SuggestionsPath + "?q=neon"} {
		result := httptest.NewRecorder()
		mux.ServeHTTP(result, httptest.NewRequest(http.MethodGet, path, nil))
		if result.Code != http.StatusServiceUnavailable || reader.observed != nil {
			t.Fatalf("unexpected handling of %s: %d, detail reader %v", path, result.Code, reader.observed)
		}
	}

	result := httptest.NewRecorder()
	mux.ServeHTTP(result, httptest.NewRequest(http.MethodGet, productHTTP.ProductsPath+"/visible-variant", nil))

	if result.Code != http.StatusServiceUnavailable || !errors.Is(reader.observed, context.DeadlineExceeded) {
		t.Fatalf("expected a safe deadline response, got %d and %v", result.Code, reader.observed)
	}
}
