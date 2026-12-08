package cart

import (
	"errors"
	"regexp"
)

const (
	MinQuantity = 1
	MaxQuantity = 10
	MaxOffers   = 50
	MaxUnits    = 100
	Currency    = "EUR"
)

type Issue string

const (
	Available          Issue = "AVAILABLE"
	OfferNotFound      Issue = "OFFER_NOT_FOUND"
	ProductUnavailable Issue = "PRODUCT_UNAVAILABLE"
	SellerUnavailable  Issue = "SELLER_UNAVAILABLE"
	OfferUnavailable   Issue = "OFFER_UNAVAILABLE"
	OutOfStock         Issue = "OUT_OF_STOCK"
	InsufficientStock  Issue = "INSUFFICIENT_STOCK"
	OfferLimit         Issue = "OFFER_LIMIT"
	DistinctLimit      Issue = "DISTINCT_LIMIT"
	TotalLimit         Issue = "TOTAL_LIMIT"
)

type Action string

const (
	Add    Action = "CART_ADD"
	Merge  Action = "CART_MERGE"
	Update Action = "update"
	Remove Action = "remove"
	Clear  Action = "clear"
)

var (
	ErrConflict = errors.New("cart idempotency conflict")
	ErrExpired  = errors.New("cart idempotency expired")
	ErrInactive = errors.New("inactive cart buyer")
	ErrMissing  = errors.New("cart line not found")
	ErrLimited  = errors.New("cart quantity limit")
	ErrStock    = errors.New("cart offer unavailable")
)

var uuid = regexp.MustCompile(`^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$`)

func ValidID(id string) bool { return uuid.MatchString(id) }

type Item struct {
	OfferID  string `json:"offerId"`
	Quantity int    `json:"quantity"`
}

type StoredItem struct {
	Item
	Initial int64
}

type Product struct {
	Slug     string `json:"slug"`
	Name     string `json:"name"`
	Platform string `json:"platform"`
	Region   string `json:"region"`
	ImageURL string `json:"imageUrl"`
}

type Offer struct {
	Product *Product
	Seller  string
	Price   int64
	Stock   int64
	Issue   Issue
}

type Line struct {
	Item
	Product        *Product `json:"product"`
	Seller         *string  `json:"seller"`
	UnitPrice      *int64   `json:"unitPriceMinor"`
	InitialPrice   *int64   `json:"initialPriceMinor"`
	LineTotal      *int64   `json:"lineTotalMinor"`
	PriceChanged   bool     `json:"priceChanged"`
	AvailableUnits int64    `json:"availableQuantity"`
	Availability   Issue    `json:"availability"`
}

type State struct {
	Items    []Line  `json:"items"`
	OwnerID  *string `json:"ownerId"`
	Version  int64   `json:"version"`
	Currency string  `json:"currency"`
	Quantity int     `json:"quantity"`
	Subtotal int64   `json:"subtotalMinor"`
}

type MergeLine struct {
	OfferID  string `json:"offerId"`
	Accepted int    `json:"accepted"`
	Rejected int    `json:"rejected"`
	Reason   *Issue `json:"reason"`
}

type Mutation struct {
	Action Action
	Key    string
	Items  []Item
}

// Outcome is the small, versioned commercial outcome stored for replay.
type Outcome struct {
	Version int64       `json:"appliedVersion"`
	Merge   []MergeLine `json:"merge"`
	Failure string      `json:"failure,omitempty"`
}

type Result struct {
	Cart           State       `json:"cart"`
	AppliedVersion int64       `json:"appliedVersion"`
	Merge          []MergeLine `json:"merge"`
	Replayed       bool        `json:"replayed"`
}
