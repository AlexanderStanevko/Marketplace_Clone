package transport

import "github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/catalog"

type productDetailsResponse struct {
	Product         ProductSummary  `json:"product"`
	Description     string          `json:"description"`
	Characteristics characteristics `json:"characteristics"`
	Genres          []Reference     `json:"genres"`
	Artwork         []detailArtwork `json:"artwork"`
	Variants        []detailVariant `json:"variants"`
	Offers          []detailOffer   `json:"offers"`
	HasMoreOffers   bool            `json:"hasMoreOffers"`
	HasMoreVariants bool            `json:"hasMoreVariants"`
}

type variantCharacteristics struct {
	Edition      *string       `json:"edition"`
	GiftCard     *giftCard     `json:"giftCard"`
	Subscription *subscription `json:"subscription"`
}

type characteristics struct {
	variantCharacteristics
	Game *gameMetadata `json:"game"`
}

type giftCard struct {
	FaceValueMinor int64  `json:"faceValueMinor"`
	Currency       string `json:"currency"`
}

type subscription struct {
	Duration int32  `json:"duration"`
	Unit     string `json:"unit"`
}

type gameMetadata struct {
	Developer   string  `json:"developer"`
	Publisher   string  `json:"publisher"`
	ReleaseDate *string `json:"releaseDate"`
}

type detailArtwork struct {
	ID   string  `json:"id"`
	Path string  `json:"path"`
	Alt  *string `json:"alt"`
	Type string  `json:"type"`
}

type detailVariant struct {
	ID       string    `json:"id"`
	Slug     string    `json:"slug"`
	Name     string    `json:"name"`
	Platform Reference `json:"platform"`
	Region   Reference `json:"region"`
	variantCharacteristics
}

type detailOffer struct {
	ID                string       `json:"id"`
	Seller            detailSeller `json:"seller"`
	Price             Money        `json:"price"`
	AvailableQuantity int64        `json:"availableQuantity"`
	Purchasable       bool         `json:"purchasable"`
}

type detailSeller struct {
	ID               string `json:"id"`
	Name             string `json:"name"`
	PositiveFeedback int32  `json:"positiveFeedback"`
	TotalFeedback    int32  `json:"totalFeedback"`
	PositivePercent  *int64 `json:"positivePercent"`
}

func variantDTO(v catalog.VariantCharacteristics) variantCharacteristics {
	return variantCharacteristics{
		Edition: v.Edition, GiftCard: (*giftCard)(v.GiftCard), Subscription: (*subscription)(v.Subscription),
	}
}

func detailsDTO(details catalog.ProductDetails) productDetailsResponse {
	response := productDetailsResponse{
		Product: productSummary(details.Product), Description: details.Description,
		Characteristics: characteristics{variantDTO(details.Characteristics), (*gameMetadata)(details.Game)},
		Genres:          references(details.Genres), Artwork: make([]detailArtwork, 0, len(details.Artwork)),
		Variants: make([]detailVariant, 0, len(details.Variants)), Offers: make([]detailOffer, 0, len(details.Offers)),
		HasMoreVariants: details.HasMoreVariants, HasMoreOffers: details.HasMoreOffers,
	}
	for _, image := range details.Artwork {
		response.Artwork = append(response.Artwork, detailArtwork{ID: image.ID, Path: image.Path, Alt: image.Alt, Type: image.Type})
	}
	for _, v := range details.Variants {
		response.Variants = append(response.Variants, detailVariant{
			ID: v.ID, Slug: v.Slug, Name: v.Name, Platform: Reference(v.Platform), Region: Reference(v.Region),
			variantCharacteristics: variantDTO(v.VariantCharacteristics),
		})
	}
	for _, o := range details.Offers {
		response.Offers = append(response.Offers, detailOffer{
			ID: o.ID, Price: Money(o.Price), AvailableQuantity: o.AvailableQuantity, Purchasable: o.Purchasable(),
			Seller: detailSeller{o.Seller.ID, o.Seller.Name, o.Seller.PositiveFeedback, o.Seller.TotalFeedback, o.Seller.PositivePercent()},
		})
	}
	return response
}
