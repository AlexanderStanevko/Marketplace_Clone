//go:build integration

package database_test

import (
	"fmt"
	"testing"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/checkout"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/publicmedia"
)

func TestOrderPresentationBoundsPreviewsAndPreservesCommercialSnapshots(t *testing.T) {
	f := newTestCheckout(t)
	buyer := f.buyer(t, "presentation")
	for i := range 4 {
		offer := f.offer(t, fmt.Sprintf("Presentation Seller %d", i), 2)
		f.add(t, buyer, offer, 1+i%2)
	}
	input := checkout.Confirm{Token: f.quote(t, buyer).Token, Payment: checkout.Success}
	result, err := f.service.Confirm(t.Context(), buyer, f.id(t, "SELECT gen_random_uuid()::text"), input)
	if err != nil || result.Order == nil {
		t.Fatalf("purchase fixture: %v", err)
	}
	orderID := result.Order.ID
	f.execute(t, `UPDATE offers SET status = 'INACTIVE' WHERE id IN (SELECT offer_id FROM order_items WHERE order_id = $1)`, orderID)

	history, err := f.store.History(t.Context(), buyer, "")
	if err != nil || len(history.Items) != 1 {
		t.Fatalf("order history: %v", err)
	}
	entry := history.Items[0]
	if entry.LineCount != 4 || entry.TotalQuantity != 6 || len(entry.Preview) != 3 {
		t.Fatal("expected three previews for a four-line six-unit purchase")
	}
	detail, err := f.store.Order(t.Context(), buyer, orderID)
	if err != nil || len(detail.Items) != 4 {
		t.Fatalf("order details: %v", err)
	}
	for i, line := range detail.Items {
		if line.ImageURL == nil || !publicmedia.ValidPath(*line.ImageURL) || line.UnitMinor != checkoutTestAmount {
			t.Fatalf("line %d should have safe artwork and original price", i)
		}
		if i < len(entry.Preview) && (entry.Preview[i].ID != line.ID || entry.Preview[i].Product != line.Product ||
			entry.Preview[i].ImageURL == nil || *entry.Preview[i].ImageURL != *line.ImageURL) {
			t.Fatalf("preview %d does not match the historic line", i)
		}
	}

	foreign, err := f.store.History(t.Context(), f.buyer(t, "presentation-other"), orderID)
	if err != nil || len(foreign.Items) != 0 {
		t.Fatalf("foreign history cursor: %v", err)
	}
}
