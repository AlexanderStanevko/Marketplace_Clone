package checkout

import (
	"errors"
	"time"
)

const (
	QuoteLifetime = 5 * time.Minute
	MaxTokenSize  = 8192
	MaxUnitMinor  = 1000000000
	MaxOrderMinor = 100000000000
	OrderPageSize = 20
)

type Payment string

const (
	Success Payment = "SUCCESS"
	Decline Payment = "DECLINE"
)

var (
	ErrEmpty        = errors.New("empty checkout cart")
	ErrCartChanged  = errors.New("checkout cart changed")
	ErrPrice        = errors.New("checkout price changed")
	ErrStock        = errors.New("insufficient checkout stock")
	ErrOffer        = errors.New("checkout offer unavailable")
	ErrQuote        = errors.New("invalid checkout quote")
	ErrQuoteExpired = errors.New("checkout quote expired")
	ErrDecline      = errors.New("simulated payment declined")
	ErrOrder        = errors.New("order not found")
)

type Line struct {
	OfferID   string `json:"offerId"`
	Quantity  int    `json:"quantity"`
	UnitMinor int64  `json:"unitPriceMinor"`
}

type Cart struct {
	ID      string
	Version int64
	Lines   []Line
}

type Quote struct {
	Token    string      `json:"quoteToken"`
	Expires  time.Time   `json:"expiresAt"`
	Version  int64       `json:"cartVersion"`
	Total    int64       `json:"totalMinor"`
	Currency string      `json:"currency"`
	Items    []QuoteLine `json:"items"`
}

type QuoteLine struct {
	Line
	Product string `json:"productName"`
	Seller  string `json:"seller"`
}

type Confirm struct {
	Token   string  `json:"quoteToken"`
	Payment Payment `json:"paymentSimulation"`
}

type Receipt struct {
	ID       string    `json:"id"`
	Number   string    `json:"orderNumber"`
	Total    int64     `json:"totalMinor"`
	Currency string    `json:"currency"`
	Status   string    `json:"status"`
	Created  time.Time `json:"createdAt"`
}

type Outcome struct {
	Order    *Receipt `json:"order,omitempty"`
	Declined bool     `json:"declined,omitempty"`
}

type OrderLine struct {
	ID         string  `json:"id"`
	Product    string  `json:"productName"`
	Type       string  `json:"productType"`
	Seller     string  `json:"seller"`
	Platform   string  `json:"platform"`
	Region     string  `json:"region"`
	Quantity   int     `json:"quantity"`
	UnitMinor  int64   `json:"unitPriceMinor"`
	TotalMinor int64   `json:"lineTotalMinor"`
	ImageURL   *string `json:"imageUrl"`
}

type Detail struct {
	Order Receipt     `json:"order"`
	Items []OrderLine `json:"items"`
}

type OrderPreview struct {
	ID       string  `json:"id"`
	Product  string  `json:"productName"`
	ImageURL *string `json:"imageUrl"`
}

type HistoryEntry struct {
	Receipt
	TotalQuantity int            `json:"totalQuantity"`
	LineCount     int            `json:"lineCount"`
	Preview       []OrderPreview `json:"preview"`
}

type Page struct {
	Items      []HistoryEntry `json:"items"`
	NextCursor *string        `json:"nextCursor"`
}

type Key struct {
	ID     string `json:"id"`
	LineID string `json:"lineId"`
	Value  string `json:"value"`
}
