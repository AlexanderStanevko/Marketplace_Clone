package infrastructure

import (
	"context"
	"encoding/json"
	"errors"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/cart"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/checkout"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/database/dbgen"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
)

type transaction struct {
	ctx           context.Context
	q             *dbgen.Queries
	buyer, basket pgtype.UUID
	keys          []pgtype.UUID
}

func (t *transaction) LockCart() (checkout.Cart, error) {
	active, err := t.q.LockCartBuyer(t.ctx, t.buyer)
	if err != nil {
		return checkout.Cart{}, err
	}
	if !active {
		return checkout.Cart{}, cart.ErrInactive
	}
	row, err := t.q.LockCart(t.ctx, t.buyer)
	if errors.Is(err, pgx.ErrNoRows) {
		return checkout.Cart{}, checkout.ErrCartChanged
	}
	if err != nil {
		return checkout.Cart{}, err
	}
	t.basket = row.ID
	return t.readCart(row.ID, row.Version)
}

func (t *transaction) readCart(id pgtype.UUID, version int64) (checkout.Cart, error) {
	rows, err := t.q.ReadCartItems(t.ctx, id)
	basket := checkout.Cart{ID: id.String(), Version: version, Lines: make([]checkout.Line, 0, len(rows))}
	for _, row := range rows {
		basket.Lines = append(basket.Lines, checkout.Line{OfferID: row.OfferID.String(), Quantity: int(row.Quantity)})
	}
	return basket, err
}

func (t *transaction) LockOffers(offers []string) (map[string]cart.Offer, error) {
	ids := make([]pgtype.UUID, len(offers))
	for i, offer := range offers {
		ids[i] = uuid(offer)
	}
	if err := t.q.LockCheckoutOffers(t.ctx, ids); err != nil {
		return nil, err
	}
	return t.readOffers(ids)
}

func (t *transaction) readOffers(ids []pgtype.UUID) (map[string]cart.Offer, error) {
	rows, err := t.q.ReadCartOffers(t.ctx, ids)
	offers := make(map[string]cart.Offer, len(rows))
	for _, row := range rows {
		offer := cart.Offer{Price: row.Price, Stock: row.Stock, Seller: row.Seller, Issue: cart.Issue(row.Reason)}
		if row.Slug != "" {
			offer.Product = &cart.Product{Name: row.Name}
		}
		offers[row.OfferID.String()] = offer
	}
	return offers, err
}

func (t *transaction) Allocate(basket string, quantity int) error {
	keys, err := t.q.LockCheckoutKeys(t.ctx, dbgen.LockCheckoutKeysParams{Buyer: t.buyer, Basket: uuid(basket)})
	if err != nil {
		return err
	}
	if len(keys) != quantity {
		return checkout.ErrStock
	}
	t.keys = keys
	return nil
}

func (t *transaction) Purchase() (receipt checkout.Receipt, err error) {
	data, err := t.q.WriteCheckoutPurchase(t.ctx, dbgen.WriteCheckoutPurchaseParams{Buyer: t.buyer, Basket: t.basket, Keys: t.keys})
	if err != nil {
		return receipt, err
	}
	if err = json.Unmarshal(data, &receipt); err != nil {
		return receipt, err
	}
	receipt.Created = receipt.Created.UTC()
	if err = t.q.ClearCartItems(t.ctx, t.basket); err != nil {
		return receipt, err
	}
	_, err = t.q.BumpCart(t.ctx, t.basket)
	return receipt, err
}
