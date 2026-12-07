package catalog

import (
	"errors"
	"regexp"
)

const (
	MaxSlugLength = 180
	FiltersSlug   = "filters"
	OfferLimit    = 32
	VariantLimit  = 32
	GenreLimit    = 32
	ArtworkLimit  = 8
)

var (
	ErrProductNotFound    = errors.New("product not found")
	ErrDetailsUnavailable = errors.New("product details temporarily unavailable")
	slugPattern           = regexp.MustCompile(`^[a-z0-9]+(-[a-z0-9]+)*$`)
)

func ValidSlug(slug string) bool { return len(slug) <= MaxSlugLength && slugPattern.MatchString(slug) }

type GameMetadata struct {
	Developer, Publisher string
	ReleaseDate          *string
}

type GiftCardDetails struct {
	FaceValueMinor int64
	Currency       string
}

type SubscriptionDetails struct {
	Duration int32
	Unit     string
}

type VariantCharacteristics struct {
	Edition      *string
	GiftCard     *GiftCardDetails
	Subscription *SubscriptionDetails
}

type Variant struct {
	ID, Slug, Name   string
	Platform, Region Reference
	VariantCharacteristics
}

type Artwork struct {
	ID, Path, Type string
	Alt            *string
}

type Seller struct {
	ID, Name                        string
	PositiveFeedback, TotalFeedback int32
}

func (s Seller) PositivePercent() *int64 {
	if s.TotalFeedback == 0 {
		return nil
	}
	total := int64(s.TotalFeedback)
	percent := (int64(s.PositiveFeedback)*PercentScale + total/2) / total
	return &percent
}

type Offer struct {
	ID                string
	Seller            Seller
	Price             Money
	AvailableQuantity int64
}

func (o Offer) Purchasable() bool { return o.AvailableQuantity > 0 }

type ProductDetails struct {
	Product         ProductSummary
	Description     string
	Characteristics VariantCharacteristics
	Game            *GameMetadata
	Genres          []Reference
	Artwork         []Artwork
	Variants        []Variant
	Offers          []Offer
	HasMoreOffers   bool
	HasMoreVariants bool
}
