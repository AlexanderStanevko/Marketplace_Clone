package infrastructure

import (
	"context"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/catalog"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/database/dbgen"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/publicmedia"
)

type Summaries struct{ queries *dbgen.Queries }

func New(queries *dbgen.Queries) *Summaries { return &Summaries{queries: queries} }

func (s *Summaries) newestPage(ctx context.Context, offset, limit int32) ([]catalog.ProductSummary, error) {
	rows, err := s.queries.ListProductSummaries(ctx, dbgen.ListProductSummariesParams{PageOffset: offset, PageLimit: limit})
	return mapRows(rows, err, func(row dbgen.ListProductSummariesRow) catalog.ProductSummary {
		return mapSummary(row.CatalogPricedSummary, row.AvailableQuantity)
	})
}

func (s *Summaries) BestSellers(ctx context.Context, limit int32) ([]catalog.ProductSummary, error) {
	rows, err := s.queries.ListBestSellingSummaries(ctx, limit)
	return mapRows(rows, err, func(row dbgen.ListBestSellingSummariesRow) catalog.ProductSummary {
		return mapSummary(row.CatalogPricedSummary, row.AvailableQuantity)
	})
}

func (s *Summaries) Deals(ctx context.Context, limit int32) ([]catalog.ProductSummary, error) {
	rows, err := s.queries.ListDealSummaries(ctx, dbgen.ListDealSummariesParams{
		PercentScale: catalog.PercentScale, MinimumDiscount: catalog.MinimumDealDiscount, ItemLimit: limit,
	})
	return mapRows(rows, err, func(row dbgen.ListDealSummariesRow) catalog.ProductSummary {
		return mapSummary(row.CatalogPricedSummary, row.AvailableQuantity)
	})
}

func (s *Summaries) NewArrivals(ctx context.Context, limit int32) ([]catalog.ProductSummary, error) {
	rows, err := s.queries.ListNewArrivalSummaries(ctx, limit)
	return mapRows(rows, err, func(row dbgen.ListNewArrivalSummariesRow) catalog.ProductSummary {
		return mapSummary(row.CatalogPricedSummary, row.AvailableQuantity)
	})
}

func mapRows[T any](rows []T, err error, summary func(T) catalog.ProductSummary) ([]catalog.ProductSummary, error) {
	if err != nil {
		return nil, err
	}
	items := make([]catalog.ProductSummary, 0, len(rows))
	for _, row := range rows {
		items = append(items, summary(row))
	}
	return items, nil
}

func mapSummary(r dbgen.CatalogPricedSummary, availableQuantity int64) catalog.ProductSummary {
	image, alt := r.ImageURL, r.AltText
	if !publicmedia.ValidPath(image) {
		image, alt = publicmedia.FallbackPath, nil
	}
	p := catalog.ProductSummary{
		ID: r.ID.String(), Slug: r.Slug, CatalogItemID: r.CatalogItemID.String(), CatalogItemSlug: r.CatalogItemSlug, Name: r.Name,
		Type: catalog.ProductType(r.ProductType), ImagePath: image, ImageAlt: alt,
		Platform: catalog.Reference{Code: r.PlatformCode, Name: r.PlatformName}, Region: catalog.Reference{Code: r.RegionCode, Name: r.RegionName},
	}
	var offerID *string
	if r.LowestPricedOfferID.Valid {
		value := r.LowestPricedOfferID.String()
		offerID = &value
	}
	p.SetPricing(r.PriceMinor, r.CurrencyCode, r.ReferenceMinor, offerID, availableQuantity)
	return p
}
