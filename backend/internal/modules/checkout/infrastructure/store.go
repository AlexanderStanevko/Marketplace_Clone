package infrastructure

import (
	"context"
	"errors"
	"net/http"
	"time"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/cart"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/checkout"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/checkout/application"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/database"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/database/dbgen"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/jackc/pgx/v5/pgxpool"
)

const retention = 7 * 24 * time.Hour

type Store struct {
	pool    *pgxpool.Pool
	timeout time.Duration
}

func New(pool *pgxpool.Pool, timeout time.Duration) *Store {
	return &Store{pool: pool, timeout: timeout}
}

func (s *Store) Read(ctx context.Context, buyer string) (basket checkout.Cart, offers map[string]cart.Offer, err error) {
	err = database.InReadSnapshot(ctx, s.pool, func(ctx context.Context, executor dbgen.DBTX) error {
		tx := &transaction{ctx: ctx, q: dbgen.New(executor), buyer: uuid(buyer)}
		row, err := tx.q.ReadCart(ctx, tx.buyer)
		if errors.Is(err, pgx.ErrNoRows) {
			return checkout.ErrEmpty
		}
		if err != nil {
			return err
		}
		basket, err = tx.readCart(row.ID, row.Version)
		if err != nil {
			return err
		}
		ids := make([]pgtype.UUID, len(basket.Lines))
		for i, line := range basket.Lines {
			ids[i] = uuid(line.OfferID)
		}
		offers, err = tx.readOffers(ids)
		return err
	})
	return
}

func (s *Store) Confirm(ctx context.Context, buyer, key string, input checkout.Confirm, work func(application.Transaction) (checkout.Outcome, error)) (outcome checkout.Outcome, err error) {
	err = database.InTransaction(ctx, s.pool, s.timeout, func(ctx context.Context, executor dbgen.DBTX) error {
		q := dbgen.New(executor)
		tx := &transaction{ctx: ctx, q: q, buyer: uuid(buyer)}
		scope := database.Replay{Buyer: tx.buyer, Key: uuid(key), Operation: dbgen.IdempotencyOperationCHECKOUT, Retention: retention}
		old, err := database.ClaimReplay[checkout.Outcome](ctx, q, scope, input)
		if err != nil {
			return err
		}
		if old != nil {
			outcome = *old
			return nil
		}
		outcome, err = work(tx)
		if err != nil {
			return err
		}
		status := int32(http.StatusOK)
		if outcome.Declined {
			status = http.StatusUnprocessableEntity
		}
		return database.CompleteReplay(ctx, q, scope, status, outcome)
	})
	if errors.Is(err, database.ErrReplayConflict) {
		err = cart.ErrConflict
	} else if errors.Is(err, database.ErrReplayExpired) {
		err = cart.ErrExpired
	}
	return
}

func uuid(id string) (value pgtype.UUID) {
	_ = value.Scan(id)
	return
}
