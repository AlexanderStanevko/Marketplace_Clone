package application

import (
	"context"
	"time"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/cart"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/checkout"
)

type Store interface {
	Read(ctx context.Context, buyer string) (checkout.Cart, map[string]cart.Offer, error)
	Confirm(ctx context.Context, buyer, key string, input checkout.Confirm, work func(Transaction) (checkout.Outcome, error)) (checkout.Outcome, error)
}

type Transaction interface {
	LockCart() (checkout.Cart, error)
	LockOffers(offers []string) (map[string]cart.Offer, error)
	Allocate(basket string, quantity int) error
	Purchase() (checkout.Receipt, error)
}

type Service struct {
	store  Store
	secret [32]byte
	clock  func() time.Time
}

func New(store Store, secret [32]byte, clock func() time.Time) *Service {
	return &Service{store: store, secret: secret, clock: clock}
}

func (s *Service) Quote(ctx context.Context, buyer string) (checkout.Quote, error) {
	basket, offers, err := s.store.Read(ctx, buyer)
	if err != nil {
		return checkout.Quote{}, err
	}
	items, total, err := price(basket.Lines, offers, false)
	if err != nil {
		return checkout.Quote{}, err
	}
	for i := range items {
		basket.Lines[i].UnitMinor = items[i].UnitMinor
	}
	token, expiry, err := s.issue(buyer, basket, total)
	return checkout.Quote{Token: token, Expires: expiry, Version: basket.Version,
		Total: total, Currency: cart.Currency, Items: items}, err
}

func (s *Service) Confirm(ctx context.Context, buyer, key string, input checkout.Confirm) (checkout.Outcome, error) {
	if input.Payment != checkout.Success && input.Payment != checkout.Decline {
		return checkout.Outcome{}, checkout.ErrQuote
	}
	return s.store.Confirm(ctx, buyer, key, input, func(tx Transaction) (checkout.Outcome, error) {
		var result checkout.Outcome
		data, err := s.verify(input.Token, buyer)
		if err != nil {
			return result, err
		}
		basket, err := tx.LockCart()
		if err != nil {
			return result, err
		}
		if basket.ID != data.CartID || basket.Version != data.Version || len(basket.Lines) != len(data.Lines) {
			return result, checkout.ErrCartChanged
		}
		ids := make([]string, len(basket.Lines))
		quantity := 0
		for i, line := range basket.Lines {
			if line.OfferID != data.Lines[i].OfferID || line.Quantity != data.Lines[i].Quantity {
				return result, checkout.ErrCartChanged
			}
			ids[i] = line.OfferID
			quantity += line.Quantity
		}
		offers, err := tx.LockOffers(ids)
		if err != nil {
			return result, err
		}
		_, _, err = price(data.Lines, offers, true)
		if err != nil {
			return result, err
		}
		if err = tx.Allocate(basket.ID, quantity); err != nil {
			return result, err
		}
		if s.clock().Unix() >= data.Expires {
			return result, checkout.ErrQuoteExpired
		}
		if input.Payment == checkout.Decline {
			return checkout.Outcome{Declined: true}, nil
		}
		receipt, err := tx.Purchase()
		if err != nil {
			return result, err
		}
		return checkout.Outcome{Order: &receipt}, nil
	})
}

func price(lines []checkout.Line, offers map[string]cart.Offer, compare bool) ([]checkout.QuoteLine, int64, error) {
	if len(lines) == 0 {
		return nil, 0, checkout.ErrEmpty
	}
	if len(lines) > cart.MaxOffers {
		return nil, 0, cart.ErrLimited
	}
	items := make([]checkout.QuoteLine, 0, len(lines))
	var total int64
	var count int
	for _, line := range lines {
		offer := offers[line.OfferID]
		if offer.Issue != cart.Available && offer.Issue != cart.OutOfStock || offer.Product == nil {
			return nil, 0, checkout.ErrOffer
		}
		if compare && offer.Price != line.UnitMinor {
			return nil, 0, checkout.ErrPrice
		}
		if offer.Stock < int64(line.Quantity) {
			return nil, 0, checkout.ErrStock
		}
		line.UnitMinor = offer.Price
		total += int64(line.Quantity) * line.UnitMinor
		count += line.Quantity
		items = append(items, checkout.QuoteLine{Line: line, Product: offer.Product.Name, Seller: offer.Seller})
	}
	if count > cart.MaxUnits {
		return nil, 0, cart.ErrLimited
	}
	return items, total, nil
}
