package application

import (
	"bytes"
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"strings"
	"time"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/cart"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/checkout"
)

const (
	quoteVersion = 1
	quotePurpose = "marketplace.checkout.quote.v1:"
)

var tokenEncoding = base64.RawURLEncoding.Strict()

type claims struct {
	Format   int             `json:"format"`
	ID       string          `json:"id"`
	Buyer    string          `json:"buyer"`
	CartID   string          `json:"cartId"`
	Version  int64           `json:"cartVersion"`
	Lines    []checkout.Line `json:"lines"`
	Total    int64           `json:"totalMinor"`
	Currency string          `json:"currency"`
	Issued   int64           `json:"issuedAt"`
	Expires  int64           `json:"expiresAt"`
}

func (s *Service) sign(body string) []byte {
	mac := hmac.New(sha256.New, s.secret[:])
	mac.Write([]byte(quotePurpose + body))
	return mac.Sum(nil)
}

func (s *Service) issue(buyer string, basket checkout.Cart, total int64) (string, time.Time, error) {
	var nonce [16]byte
	if _, err := rand.Read(nonce[:]); err != nil {
		return "", time.Time{}, err
	}
	now := s.clock().UTC().Truncate(time.Second)
	expiry := now.Add(checkout.QuoteLifetime)
	data, err := json.Marshal(claims{
		Format: quoteVersion, ID: hex.EncodeToString(nonce[:]), Buyer: buyer, CartID: basket.ID, Version: basket.Version,
		Lines: basket.Lines, Total: total, Currency: cart.Currency, Issued: now.Unix(), Expires: expiry.Unix(),
	})
	if err != nil {
		return "", time.Time{}, err
	}
	body := tokenEncoding.EncodeToString(data)
	return body + "." + tokenEncoding.EncodeToString(s.sign(body)), expiry, nil
}

func (s *Service) verify(token, buyer string) (claims, error) {
	var data claims
	body, tag, joined := strings.Cut(token, ".")
	if !joined || len(token) > checkout.MaxTokenSize {
		return data, checkout.ErrQuote
	}
	signature, err := tokenEncoding.DecodeString(tag)
	if err != nil || tokenEncoding.EncodeToString(signature) != tag || !hmac.Equal(signature, s.sign(body)) {
		return data, checkout.ErrQuote
	}
	raw, err := tokenEncoding.DecodeString(body)
	if err != nil || tokenEncoding.EncodeToString(raw) != body || json.Unmarshal(raw, &data) != nil {
		return data, checkout.ErrQuote
	}
	canonical, err := json.Marshal(data)
	if err != nil || !bytes.Equal(raw, canonical) || !data.valid(buyer) || data.Issued > s.clock().Unix() {
		return data, checkout.ErrQuote
	}
	if s.clock().Unix() >= data.Expires {
		return data, checkout.ErrQuoteExpired
	}
	return data, nil
}

func (c claims) valid(buyer string) bool {
	if c.Format != quoteVersion || c.Buyer != buyer || !cart.ValidID(c.Buyer) ||
		!cart.ValidID(c.CartID) || c.Version < 0 || c.Currency != cart.Currency ||
		c.Issued <= 0 || c.Expires <= c.Issued || c.Expires-c.Issued != int64(checkout.QuoteLifetime/time.Second) ||
		len(c.ID) != 32 || len(c.Lines) == 0 || len(c.Lines) > cart.MaxOffers {
		return false
	}
	if _, err := hex.DecodeString(c.ID); err != nil {
		return false
	}
	var total int64
	var quantity int
	previous := ""
	for _, line := range c.Lines {
		if !cart.ValidID(line.OfferID) || line.OfferID <= previous ||
			line.Quantity < cart.MinQuantity || line.Quantity > cart.MaxQuantity ||
			line.UnitMinor < 1 || line.UnitMinor > checkout.MaxUnitMinor {
			return false
		}
		quantity += line.Quantity
		total += int64(line.Quantity) * line.UnitMinor
		previous = line.OfferID
	}
	return quantity <= cart.MaxUnits && total == c.Total && total <= checkout.MaxOrderMinor
}
