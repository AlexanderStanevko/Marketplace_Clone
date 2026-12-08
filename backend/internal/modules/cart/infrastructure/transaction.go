package infrastructure

import (
	"context"
	"errors"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/cart"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/database/dbgen"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
)

type transaction struct {
	ctx      context.Context
	q        *dbgen.Queries
	buyer    pgtype.UUID
	id       pgtype.UUID
	mutation cart.Mutation
}

func (t *transaction) Lock() (int64, []cart.StoredItem, error) {
	active, err := t.q.LockCartBuyer(t.ctx, t.buyer)
	if err != nil {
		return 0, nil, err
	}
	if !active {
		return 0, nil, cart.ErrInactive
	}
	row, err := t.q.LockCart(t.ctx, t.buyer)
	if errors.Is(err, pgx.ErrNoRows) && t.mutation.Key != "" {
		if err = t.q.CreateCart(t.ctx, t.buyer); err != nil {
			return 0, nil, err
		}
		row, err = t.q.LockCart(t.ctx, t.buyer)
	}
	if errors.Is(err, pgx.ErrNoRows) {
		return 0, nil, nil
	}
	if err != nil {
		return 0, nil, err
	}
	t.id = row.ID
	items, _, err := readItems(t.ctx, t.q, t.id)
	return row.Version, items, err
}

func (t *transaction) Offers(ids []string, lock bool) (map[string]cart.Offer, error) {
	if lock {
		if err := t.q.LockCartOffers(t.ctx, offerIDs(ids)); err != nil {
			return nil, err
		}
	}
	return readOffers(t.ctx, t.q, ids)
}

func (t *transaction) Save(items []cart.StoredItem, clear bool) (int64, error) {
	if clear {
		if err := t.q.ClearCartItems(t.ctx, t.id); err != nil {
			return 0, err
		}
	}
	batch := dbgen.SetCartItemsParams{Cart: t.id}
	for _, line := range items {
		id := uuid(line.OfferID)
		if line.Quantity == 0 {
			if err := t.q.RemoveCartItem(t.ctx, dbgen.RemoveCartItemParams{Cart: t.id, OfferID: id}); err != nil {
				return 0, err
			}
			continue
		}
		batch.OfferIds = append(batch.OfferIds, id)
		batch.Quantities = append(batch.Quantities, int32(line.Quantity))
		batch.Prices = append(batch.Prices, line.Initial)
	}
	if len(batch.OfferIds) > 0 {
		if err := t.q.SetCartItems(t.ctx, batch); err != nil {
			return 0, err
		}
	}
	return t.q.BumpCart(t.ctx, t.id)
}
