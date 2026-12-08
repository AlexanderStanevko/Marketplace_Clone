package infrastructure

import (
	"context"
	"errors"
	"time"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/cart"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/cart/application"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/database"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/database/dbgen"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/publicmedia"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Store struct {
	pool    *pgxpool.Pool
	timeout time.Duration
}

func New(pool *pgxpool.Pool, timeout time.Duration) *Store {
	return &Store{pool: pool, timeout: timeout}
}

func (s *Store) Offers(ctx context.Context, ids []string) (map[string]cart.Offer, error) {
	return readOffers(ctx, dbgen.New(s.pool), ids)
}

func (s *Store) Read(ctx context.Context, buyer string) (version int64, items []cart.StoredItem, offers map[string]cart.Offer, err error) {
	err = database.InReadSnapshot(ctx, s.pool, func(ctx context.Context, executor dbgen.DBTX) error {
		q := dbgen.New(executor)
		account, err := q.ReadCart(ctx, uuid(buyer))
		if errors.Is(err, pgx.ErrNoRows) {
			return nil
		}
		if err != nil {
			return err
		}
		version = account.Version
		var ids []string
		items, ids, err = readItems(ctx, q, account.ID)
		if err != nil {
			return err
		}
		offers, err = readOffers(ctx, q, ids)
		return err
	})
	return
}

func (s *Store) Change(ctx context.Context, buyer string, mutation cart.Mutation, work func(application.Transaction) error) error {
	return database.InTransaction(ctx, s.pool, s.timeout, func(ctx context.Context, executor dbgen.DBTX) error {
		tx := &transaction{ctx: ctx, q: dbgen.New(executor), buyer: uuid(buyer), mutation: mutation}
		return work(tx)
	})
}

func uuid(id string) (value pgtype.UUID) {
	// All IDs come from validated DTOs, session identity, or typed SQL columns.
	_ = value.Scan(id)
	return
}

func readItems(ctx context.Context, q *dbgen.Queries, id pgtype.UUID) ([]cart.StoredItem, []string, error) {
	rows, err := q.ReadCartItems(ctx, id)
	if err != nil {
		return nil, nil, err
	}
	items := make([]cart.StoredItem, 0, len(rows))
	ids := make([]string, 0, len(rows))
	for _, row := range rows {
		id := row.OfferID.String()
		ids = append(ids, id)
		items = append(items, cart.StoredItem{Item: cart.Item{OfferID: id, Quantity: int(row.Quantity)}, Initial: row.PriceAtAddMinor})
	}
	return items, ids, nil
}

func readOffers(ctx context.Context, q *dbgen.Queries, ids []string) (map[string]cart.Offer, error) {
	if len(ids) == 0 {
		return nil, nil
	}
	rows, err := q.ReadCartOffers(ctx, offerIDs(ids))
	if err != nil {
		return nil, err
	}
	result := make(map[string]cart.Offer, len(rows))
	for _, row := range rows {
		offer := cart.Offer{Seller: row.Seller, Price: row.Price, Stock: row.Stock, Issue: cart.Issue(row.Reason)}
		if row.Slug != "" {
			image := row.ImageURL
			if !publicmedia.ValidPath(image) {
				image = publicmedia.FallbackPath
			}
			offer.Product = &cart.Product{Slug: row.Slug, Name: row.Name, Platform: row.Platform, Region: row.Region, ImageURL: image}
		}
		result[row.OfferID.String()] = offer
	}
	return result, nil
}

func offerIDs(ids []string) []pgtype.UUID {
	values := make([]pgtype.UUID, len(ids))
	for i, id := range ids {
		values[i] = uuid(id)
	}
	return values
}
