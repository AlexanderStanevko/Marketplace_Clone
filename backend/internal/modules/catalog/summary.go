package catalog

type ProductType string

const (
	Game                ProductType = "GAME"
	DLC                 ProductType = "DLC"
	GiftCard            ProductType = "GIFT_CARD"
	Subscription        ProductType = "SUBSCRIPTION"
	Software            ProductType = "SOFTWARE"
	SettlementCurrency              = "EUR"
	MinimumDealDiscount             = 10
	PercentScale                    = 100
)

type Money struct {
	AmountMinor int64
	Currency    string
}
type Reference struct{ Code, Name string }

type ProductSummary struct {
	ID, Slug, CatalogItemID, CatalogItemSlug, Name, ImagePath string
	Type                                                      ProductType
	ImageAlt                                                  *string
	Platform, Region                                          Reference
	Price, ReferencePrice                                     *Money
	LowestPricedOfferID                                       *string
	LowestPricedOfferAvailableQuantity                        *int64
	DiscountPercent                                           *int
}

func (p ProductSummary) Available() bool { return p.Price != nil }

// SetPricing is used by all collections. The accepted database amount bound keeps the integer product safe.
func (p *ProductSummary) SetPricing(amount *int64, currency *string, reference *int64, offerID *string, availableQuantity int64) {
	if amount == nil || currency == nil || offerID == nil {
		return
	}
	p.Price = &Money{AmountMinor: *amount, Currency: *currency}
	p.LowestPricedOfferID = offerID
	p.LowestPricedOfferAvailableQuantity = &availableQuantity
	if reference != nil && *reference > *amount {
		p.ReferencePrice = &Money{AmountMinor: *reference, Currency: *currency}
		discount := int((*reference - *amount) * PercentScale / *reference)
		p.DiscountPercent = &discount
	}
}
