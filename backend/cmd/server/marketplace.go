package main

import (
	"context"
	"log/slog"
	"net/http"
	"time"

	catalog "github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/catalog/application"
	summaries "github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/catalog/infrastructure"
	productHTTP "github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/catalog/transport"
	homepage "github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/homepage/application"
	content "github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/homepage/infrastructure"
	homeHTTP "github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/homepage/transport"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/database/dbgen"
)

// Leave time to send the response before the five-second frontend timeout.
const marketplaceRequestTimeout = 4 * time.Second

func marketplaceRoutes(queries *dbgen.Queries, detail productHTTP.DetailReader, queryTimeout time.Duration, logger *slog.Logger) func(*http.ServeMux) {
	var products productHTTP.Reader
	var home homeHTTP.Lister
	if queries != nil {
		reads := summaries.New(queries)
		products = catalog.New(reads)
		home = homepage.New(content.New(queries), reads, time.Now, logger, queryTimeout)
	}
	return func(mux *http.ServeMux) {
		readTimeout := min(queryTimeout, marketplaceRequestTimeout)
		mux.Handle(http.MethodGet+" "+productHTTP.ProductsPath,
			withMarketplaceDeadline(readTimeout, productHTTP.Products(products)))
		mux.Handle(http.MethodGet+" "+productHTTP.SuggestionsPath,
			withMarketplaceDeadline(readTimeout, productHTTP.Suggestions(products)))
		mux.Handle(http.MethodGet+" "+productHTTP.FiltersPath,
			withMarketplaceDeadline(readTimeout, productHTTP.Filters(products)))
		mux.Handle(http.MethodGet+" "+productHTTP.ProductPath,
			withMarketplaceDeadline(readTimeout, productHTTP.Product(detail)))
		mux.Handle(http.MethodGet+" "+homeHTTP.HomepagePath,
			withMarketplaceDeadline(marketplaceRequestTimeout, homeHTTP.Homepage(home)))
	}
}

func withMarketplaceDeadline(timeout time.Duration, next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		ctx, cancel := context.WithTimeout(r.Context(), timeout)
		defer cancel()
		next.ServeHTTP(w, r.WithContext(ctx))
	}
}
