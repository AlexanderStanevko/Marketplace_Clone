package infrastructure

import (
	"context"
	"errors"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/catalog"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/database/dbgen"
	"github.com/jackc/pgx/v5/pgtype"
)

func (s *Summaries) Page(ctx context.Context, criteria catalog.Criteria, offset, limit int32) ([]catalog.ProductSummary, error) {
	if criteria.IsNewestBrowse() {
		return s.newestPage(ctx, offset, limit)
	}
	types := make([]string, len(criteria.Types))
	for i, value := range criteria.Types {
		types[i] = string(value)
	}
	rows, err := s.queries.SearchCatalog(ctx, dbgen.SearchCatalogParams{
		Term: criteria.Query, ProductTypes: types, Platforms: array(criteria.Platforms), Regions: array(criteria.Regions),
		Genres: array(criteria.Genres), MinPrice: criteria.MinPrice, MaxPrice: criteria.MaxPrice,
		PricesFirst: criteria.PricesFirst(), SortMode: string(criteria.Order()), Availability: string(criteria.Availability),
		PageOffset: offset, PageLimit: limit,
	})
	return mapRows(rows, err, searchedSummary)
}

func array(values []string) []string {
	if values == nil {
		return []string{}
	}
	return values
}

func searchedSummary(row dbgen.SearchCatalogRow) catalog.ProductSummary {
	return mapSummary(pricedFact(row.CatalogProductFact, row.PriceMinor, row.CurrencyCode, row.LowestPricedOfferID), row.AvailableQuantity)
}

func pricedFact(f dbgen.CatalogProductFact, amount int64, currencyCode string, offerID pgtype.UUID) dbgen.CatalogPricedSummary {
	var price *int64
	var currency *string
	var reference *int64
	if amount > 0 {
		price, currency = &amount, &currencyCode
		if f.ReferenceCurrency != nil && *f.ReferenceCurrency == currencyCode {
			reference = f.ReferencePriceMinor
		}
	}
	return dbgen.CatalogPricedSummary{
		ID: f.ID, Slug: f.Slug, Name: f.Name, CatalogItemID: f.CatalogItemID, CatalogItemSlug: f.CatalogItemSlug,
		ProductType: f.ProductType, ImageURL: f.ImageURL, AltText: f.AltText, PlatformCode: f.PlatformCode,
		PlatformName: f.PlatformName, RegionCode: f.RegionCode, RegionName: f.RegionName,
		PriceMinor: price, CurrencyCode: currency, ReferenceMinor: reference, LowestPricedOfferID: offerID,
	}
}

func (s *Summaries) Filters(ctx context.Context) (catalog.FilterOptions, error) {
	options := catalog.FilterOptions{Types: catalog.ProductTypes()}
	rows, err := s.queries.ListCatalogFilterOptions(ctx, catalog.MaxFilterOptions)
	if err != nil {
		return options, err
	}
	for _, row := range rows {
		value := catalog.Reference{Code: row.Code, Name: row.Name}
		switch row.Kind {
		case "platform":
			options.Platforms = append(options.Platforms, value)
		case "region":
			options.Regions = append(options.Regions, value)
		case "genre":
			options.Genres = append(options.Genres, value)
		default:
			return options, errors.New("unknown catalog filter dimension")
		}
	}
	return options, nil
}
