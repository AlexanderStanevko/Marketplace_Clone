//go:build integration

package database_test

import (
	"testing"
	"time"

	summaries "github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/catalog/infrastructure"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/database/dbgen"
)

func TestMarketplaceBestSellerWindowQuantitiesAndTies(t *testing.T) {
	pool := testDatabase(t, 3*time.Second)
	tx := isolatedTransaction(t, pool)
	now := time.Date(2026, 12, 4, 0, 0, 0, 0, time.UTC)
	start := now.AddDate(0, 0, -30)
	const recentPurchase = "00000011-0000-4000-8000-000000000001"
	const expansionLine = "00000012-0000-4000-8000-000000000002"
	const expansion = "00000005-0000-4000-8000-000000000003"
	const standard = "00000005-0000-4000-8000-000000000001"
	const firstSale = `SELECT product_id::text FROM public.marketplace_completed_units_at($1)
		ORDER BY sold_units DESC, product_id LIMIT 1`
	if _, err := tx.Exec(t.Context(), `UPDATE orders SET created_at=$1 WHERE id=$2`, start, recentPurchase); err != nil {
		t.Fatal(err)
	}
	if _, err := tx.Exec(t.Context(), `UPDATE order_items SET quantity=3,line_total_minor=unit_price_minor*3 WHERE id=$1`, expansionLine); err != nil {
		t.Fatal(err)
	}
	var first string
	err := tx.QueryRow(t.Context(), firstSale, now).Scan(&first)
	if err != nil || first != expansion {
		t.Fatal("quantity or inclusive lower bound incorrect", err)
	}
	if _, err := tx.Exec(t.Context(), `UPDATE order_items SET quantity=2,line_total_minor=unit_price_minor*2 WHERE id=$1`, expansionLine); err != nil {
		t.Fatal(err)
	}
	err = tx.QueryRow(t.Context(), firstSale, now).Scan(&first)
	if err != nil || first != standard {
		t.Fatal("product-ID tie breaker incorrect", err)
	}
	var atEnd int
	if err := tx.QueryRow(t.Context(), `SELECT count(*) FROM public.marketplace_completed_units_at($1)
		WHERE product_id=$2`, start, standard).Scan(&atEnd); err != nil {
		t.Fatal(err)
	}
	if atEnd != 0 {
		t.Fatal("upper boundary must be exclusive")
	}

	if _, err := tx.Exec(t.Context(), `UPDATE products SET status='DRAFT' WHERE id=$1`, standard); err != nil {
		t.Fatal(err)
	}
	if err := tx.QueryRow(t.Context(), firstSale, now).Scan(&first); err != nil || first != expansion {
		t.Fatal("unpublished product sales were exposed", err)
	}
	if _, err := tx.Exec(t.Context(), `UPDATE offers SET status='INACTIVE' WHERE product_id=$1`, expansion); err != nil {
		t.Fatal(err)
	}
	var unavailable int
	if err := tx.QueryRow(t.Context(), `SELECT count(*) FROM public.marketplace_completed_units_at($1)
		WHERE product_id IN ($2,$3)`, now, standard, expansion).Scan(&unavailable); err != nil || unavailable != 0 {
		t.Fatal("sales were exposed for products without a purchasable offer", err)
	}
}

func TestMarketplaceDealsExactThresholdAndAvailability(t *testing.T) {
	pool := testDatabase(t, 3*time.Second)
	tx := isolatedTransaction(t, pool)
	reads := summaries.New(dbgen.New(tx))
	const variant = "00000005-0000-4000-8000-000000000001"
	const lowestOffer = "00000008-0000-4000-8000-000000000001"
	if _, err := tx.Exec(t.Context(), `UPDATE offers SET price_minor=1800 WHERE id=$1`, lowestOffer); err != nil {
		t.Fatal(err)
	}
	for _, tc := range []struct {
		reference int
		present   bool
	}{{2000, true}, {1999, false}} {
		if _, err := tx.Exec(t.Context(), `UPDATE products SET reference_price_minor=$1 WHERE id=$2`, tc.reference, variant); err != nil {
			t.Fatal(err)
		}
		products, err := reads.Deals(t.Context(), 48)
		if err != nil {
			t.Fatal(err)
		}
		found := false
		for i, p := range products {
			if p.DiscountPercent == nil || *p.DiscountPercent < 10 || p.Price == nil || !p.Available() {
				t.Fatal("ineligible deal")
			}
			if i > 0 && *products[i-1].DiscountPercent < *p.DiscountPercent {
				t.Fatal("discount order incorrect")
			}
			if p.ID == variant {
				found = true
			}
		}
		if found != tc.present {
			t.Fatalf("threshold for %d did not match", tc.reference)
		}
	}
	_, err := tx.Exec(t.Context(), `UPDATE products SET reference_currency='USD' WHERE id=$1`, variant)
	assertPostgresError(t, err, "23514", "products_reference_price_ck")
}
