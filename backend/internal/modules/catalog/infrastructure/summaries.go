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
	return mapRows(rows, err, func(row dbgen.ListProductSummariesRow) dbgen.CatalogProductSummary { return row.CatalogProductSummary })
}

func (s *Summaries) BestSellers(ctx context.Context, limit int32) ([]catalog.ProductSummary, error) {
	rows, err := s.queries.ListBestSellingSummaries(ctx, limit)
	return mapRows(rows, err, func(row dbgen.ListBestSellingSummariesRow) dbgen.CatalogProductSummary {
		return row.CatalogProductSummary
	})
}

func (s *Summaries) Deals(ctx context.Context, limit int32) ([]catalog.ProductSummary, error) {
	rows, err := s.queries.ListDealSummaries(ctx, dbgen.ListDealSummariesParams{
		PercentScale: catalog.PercentScale, MinimumDiscount: catalog.MinimumDealDiscount, ItemLimit: limit,
	})
	return mapRows(rows, err, func(row dbgen.ListDealSummariesRow) dbgen.CatalogProductSummary { return row.CatalogProductSummary })
}

func (s *Summaries) NewArrivals(ctx context.Context, limit int32) ([]catalog.ProductSummary, error) {
	rows, err := s.queries.ListNewArrivalSummaries(ctx, limit)
	return mapRows(rows, err, func(row dbgen.ListNewArrivalSummariesRow) dbgen.CatalogProductSummary {
		return row.CatalogProductSummary
	})
}

func mapRows[T any](rows []T, err error, summary func(T) dbgen.CatalogProductSummary) ([]catalog.ProductSummary, error) {
	if err != nil {
		return nil, err
	}
	items := make([]catalog.ProductSummary, 0, len(rows))
	for _, row := range rows {
		items = append(items, mapSummary(summary(row)))
	}
	return items, nil
}

func mapSummary(r dbgen.CatalogProductSummary) catalog.ProductSummary {
	image, alt := r.ImageURL, r.AltText
	if !publicmedia.ValidPath(image) {
		image, alt = publicmedia.FallbackPath, nil
	}
	p := catalog.ProductSummary{
		ID: r.ID.String(), Slug: r.Slug, CatalogItemID: r.CatalogItemID.String(), CatalogItemSlug: r.CatalogItemSlug, Name: r.Name,
		Type: catalog.ProductType(r.ProductType), ImagePath: image, ImageAlt: alt,
		Platform: catalog.Reference{Code: r.PlatformCode, Name: r.PlatformName}, Region: catalog.Reference{Code: r.RegionCode, Name: r.RegionName},
	}
	p.SetPricing(r.PriceMinor, r.CurrencyCode, r.ReferenceMinor)
	return p
}
