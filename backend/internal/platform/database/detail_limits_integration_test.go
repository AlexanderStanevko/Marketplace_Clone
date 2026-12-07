//go:build integration

package database_test

import (
	"context"
	"testing"
	"time"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/catalog"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/catalog/infrastructure"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/database"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/database/dbgen"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/tooling/dbverify"
)

func TestDetailOfferCapAndReadSnapshot(t *testing.T) {
	const sellerPrefix = "Detail cap verification seller "
	const canvasSlug = "canvas-workshop-global"
	owner := testDatabase(t, 3*time.Second)
	runtime := openIntegrationPool(t, dbverify.TestRuntimeURLEnv, 3*time.Second, 1)
	read := infrastructure.NewDetails(runtime)
	ownerConn, err := owner.Acquire(t.Context())
	if err != nil {
		t.Fatal(err)
	}
	defer ownerConn.Release()
	if err := authorizeConnection(t.Context(), ownerConn); err != nil {
		t.Fatal(err)
	}
	defer func() {
		ctx, cancel := context.WithTimeout(context.Background(), 3*time.Second)
		defer cancel()
		if _, err := ownerConn.Exec(ctx, "DELETE FROM offers WHERE seller_id IN (SELECT id FROM sellers WHERE starts_with(name, $1))", sellerPrefix); err != nil {
			t.Error("could not clean up offer-limit fixtures")
			return
		}
		if _, err := ownerConn.Exec(ctx, "DELETE FROM sellers WHERE starts_with(name, $1)", sellerPrefix); err != nil {
			t.Error("could not clean up seller-limit fixtures")
		}
	}()

	err = database.InReadSnapshot(t.Context(), runtime, func(ctx context.Context, tx dbgen.DBTX) error {
		queries := dbgen.New(tx)
		row, err := queries.GetProductDetails(ctx, canvasSlug)
		if err != nil {
			return err
		}
		// Commit independent writes after establishing the reader's snapshot.
		_, err = ownerConn.Exec(ctx, `
			WITH fixtures AS (
				INSERT INTO sellers (name, status)
				SELECT $1::text || n, 'ACTIVE' FROM generate_series(1, $2::integer) n
				RETURNING id
			)
			INSERT INTO offers (product_id, seller_id, price_minor, status)
			SELECT p.id, s.id, 100, 'ACTIVE' FROM fixtures s CROSS JOIN products p
			WHERE p.slug IN ($3, $4)`, sellerPrefix, catalog.OfferLimit+2, canvasSlug, neonDetailSlug)
		if err != nil {
			return err
		}
		offers, err := queries.ListProductOffers(ctx, dbgen.ListProductOffersParams{ProductID: row.CatalogProductFact.ID, RowLimit: catalog.OfferLimit + 1})
		if len(offers) != 0 {
			t.Fatal("snapshot observed offers inserted after the first read")
		}
		return err
	})
	if err != nil {
		t.Fatal(err)
	}

	for _, tt := range []struct {
		slug     string
		hasStock bool
	}{
		{canvasSlug, false},
		{neonDetailSlug, true},
	} {
		t.Run(tt.slug, func(t *testing.T) {
			detail, err := read.ProductDetails(t.Context(), tt.slug)

			if err != nil || len(detail.Offers) != catalog.OfferLimit || !detail.HasMoreOffers {
				t.Fatalf("expected a bounded result with lookahead: %v", err)
			}
			if (detail.Product.Price != nil) != tt.hasStock || detail.Offers[0].Purchasable() != tt.hasStock {
				t.Fatal("wrong eligibility or stock ordering")
			}
			if tt.hasStock && *detail.Product.Price != detail.Offers[0].Price {
				t.Fatal("the first purchasable offer must supply the minimum price")
			}
			for i := 1; i < len(detail.Offers); i++ {
				a, b := detail.Offers[i-1], detail.Offers[i]
				if !a.Purchasable() && !b.Purchasable() && a.Price == b.Price && a.ID >= b.ID {
					t.Fatal("equal-price sold-out offers must be ordered by ascending ID")
				}
			}
		})
	}
}
