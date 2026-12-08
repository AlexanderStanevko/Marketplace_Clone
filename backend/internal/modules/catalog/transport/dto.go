package transport

import "github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/catalog"

type Money struct {
	AmountMinor int64  `json:"amountMinor"`
	Currency    string `json:"currency"`
}

type Reference struct {
	Code string `json:"code"`
	Name string `json:"name"`
}

type suggestionsResponse struct {
	Items []ProductSummary `json:"items"`
}

type filtersResponse struct {
	Types     []catalog.ProductType `json:"types"`
	Platforms []Reference           `json:"platforms"`
	Regions   []Reference           `json:"regions"`
	Genres    []Reference           `json:"genres"`
}

func toFilters(options catalog.FilterOptions) filtersResponse {
	return filtersResponse{
		Types: options.Types, Platforms: references(options.Platforms),
		Regions: references(options.Regions), Genres: references(options.Genres),
	}
}

func references(values []catalog.Reference) []Reference {
	result := make([]Reference, 0, len(values))
	for _, value := range values {
		result = append(result, Reference(value))
	}
	return result
}

type ProductSummary struct {
	ID                                 string              `json:"id"`
	Slug                               string              `json:"slug"`
	CatalogItemID                      string              `json:"catalogItemId"`
	CatalogItemSlug                    string              `json:"catalogItemSlug"`
	Name                               string              `json:"name"`
	Type                               catalog.ProductType `json:"type"`
	ImagePath                          string              `json:"imagePath"`
	ImageAlt                           *string             `json:"imageAlt"`
	Platform                           Reference           `json:"platform"`
	Region                             Reference           `json:"region"`
	Available                          bool                `json:"available"`
	Price                              *Money              `json:"price"`
	LowestPricedOfferID                *string             `json:"lowestPricedOfferId"`
	LowestPricedOfferAvailableQuantity *int64              `json:"lowestPricedOfferAvailableQuantity"`
	ReferencePrice                     *Money              `json:"referencePrice"`
	DiscountPercent                    *int                `json:"discountPercent"`
}

func ProductSummaries(items []catalog.ProductSummary) []ProductSummary {
	result := make([]ProductSummary, 0, len(items))
	for _, p := range items {
		result = append(result, productSummary(p))
	}
	return result
}

func productSummary(p catalog.ProductSummary) ProductSummary {
	return ProductSummary{
		ID: p.ID, Slug: p.Slug, CatalogItemID: p.CatalogItemID, CatalogItemSlug: p.CatalogItemSlug, Name: p.Name, Type: p.Type,
		ImagePath: p.ImagePath, ImageAlt: p.ImageAlt, Platform: Reference(p.Platform), Region: Reference(p.Region),
		Available: p.Available(), Price: (*Money)(p.Price), ReferencePrice: (*Money)(p.ReferencePrice), DiscountPercent: p.DiscountPercent,
		LowestPricedOfferID:                p.LowestPricedOfferID,
		LowestPricedOfferAvailableQuantity: p.LowestPricedOfferAvailableQuantity,
	}
}
