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

type ProductSummary struct {
	ID              string              `json:"id"`
	Slug            string              `json:"slug"`
	CatalogItemID   string              `json:"catalogItemId"`
	CatalogItemSlug string              `json:"catalogItemSlug"`
	Name            string              `json:"name"`
	Type            catalog.ProductType `json:"type"`
	ImagePath       string              `json:"imagePath"`
	ImageAlt        *string             `json:"imageAlt"`
	Platform        Reference           `json:"platform"`
	Region          Reference           `json:"region"`
	Available       bool                `json:"available"`
	Price           *Money              `json:"price"`
	ReferencePrice  *Money              `json:"referencePrice"`
	DiscountPercent *int                `json:"discountPercent"`
}

func ProductSummaries(items []catalog.ProductSummary) []ProductSummary {
	result := make([]ProductSummary, 0, len(items))
	for _, p := range items {
		result = append(result, ProductSummary{
			ID: p.ID, Slug: p.Slug, CatalogItemID: p.CatalogItemID, CatalogItemSlug: p.CatalogItemSlug, Name: p.Name, Type: p.Type,
			ImagePath: p.ImagePath, ImageAlt: p.ImageAlt, Platform: Reference(p.Platform), Region: Reference(p.Region),
			Available: p.Available(), Price: (*Money)(p.Price), ReferencePrice: (*Money)(p.ReferencePrice), DiscountPercent: p.DiscountPercent,
		})
	}
	return result
}
