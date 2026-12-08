//go:build integration

package database_test

import (
	"errors"
	"testing"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/cart"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/checkout"
)

func TestCheckoutPurchaseReplaysOneAtomicOrderAndRetainsHistoricalSnapshots(t *testing.T) {
	f := newTestCheckout(t)
	first, second := f.offer(t, "Checkout first seller", 2), f.offer(t, "Checkout second seller", 1)
	buyer, other := f.buyer(t, "purchase"), f.buyer(t, "foreign")
	f.add(t, buyer, second, 1)
	f.add(t, buyer, first, 2)
	quote := f.quote(t, buyer)
	key := f.id(t, "SELECT gen_random_uuid()::text")
	input := checkout.Confirm{Token: quote.Token, Payment: checkout.Success}

	results, failures := confirmTogether(f, t.Context(), []string{buyer, buyer}, []string{key, key}, []checkout.Confirm{input, input})

	if failures[0] != nil || failures[1] != nil || !sameReceipt(results[0].Order, results[1].Order) ||
		results[0].Order.Total != 3*checkoutTestAmount {
		t.Fatalf("same request did not replay one purchase: %v", failures)
	}
	receipt := results[0].Order
	f.now = f.now.Add(checkout.QuoteLifetime)
	replay, err := f.service.Confirm(t.Context(), buyer, key, input)
	if err != nil || !sameReceipt(replay.Order, receipt) {
		t.Fatalf("replay after expiration: %v", err)
	}
	changed := input
	changed.Payment = checkout.Decline
	if _, err = f.service.Confirm(t.Context(), buyer, key, changed); !errors.Is(err, cart.ErrConflict) {
		t.Fatalf("changed confirmation: %v", err)
	}
	if _, err = f.service.Confirm(t.Context(), other, key, input); !errors.Is(err, checkout.ErrQuote) {
		t.Fatalf("foreign quote replay: %v", err)
	}
	state, err := f.cart.Read(t.Context(), buyer)
	if err != nil || state.Quantity != 0 || state.Version != quote.Version+1 {
		t.Fatalf("purchase must clear and increment the cart: %v", err)
	}

	f.execute(t, "UPDATE offers SET status = 'INACTIVE', price_minor = price_minor + 1 WHERE id = $1 OR id = $2", first, second)
	history, err := f.store.History(t.Context(), buyer, "")
	if err != nil || len(history.Items) != 1 || !sameReceipt(&history.Items[0].Receipt, receipt) || history.NextCursor != nil {
		t.Fatalf("owner history: %v", err)
	}
	later, err := f.store.History(t.Context(), buyer, receipt.ID)
	if err != nil || len(later.Items) != 0 {
		t.Fatalf("history cursor: %v", err)
	}
	detail, err := f.store.Order(t.Context(), buyer, receipt.ID)
	if err != nil || len(detail.Items) != 2 || detail.Order.Total != receipt.Total ||
		detail.Items[0].UnitMinor != checkoutTestAmount || detail.Items[1].UnitMinor != checkoutTestAmount {
		t.Fatalf("historical details: %v", err)
	}
	keys, err := f.store.Keys(t.Context(), buyer, receipt.ID)
	if err != nil || len(keys) != 3 {
		t.Fatalf("exact key count: %d, %v", len(keys), err)
	}
	byLine := make(map[string]int)
	for _, key := range keys {
		byLine[key.LineID]++
	}
	for _, line := range detail.Items {
		if byLine[line.ID] != line.Quantity {
			t.Fatal("wrong number of purchased keys for a line")
		}
	}
	if amount := f.id(t, "SELECT amount_minor::text FROM payments WHERE order_id = $1 AND currency_code = 'EUR' AND status = 'SUCCEEDED'", receipt.ID); amount != "262962" {
		t.Fatal("payment amount must match the order")
	}
	if days := f.id(t, "SELECT extract(day FROM expires_at - created_at)::text FROM idempotency_records WHERE user_id = $1 AND operation = 'CHECKOUT'", buyer); days != "7" {
		t.Fatal("checkout replay must have seven days of retention")
	}
	if _, err = f.store.Order(t.Context(), other, receipt.ID); !errors.Is(err, checkout.ErrOrder) {
		t.Fatalf("foreign detail: %v", err)
	}
	if _, err = f.store.Keys(t.Context(), other, receipt.ID); !errors.Is(err, checkout.ErrOrder) {
		t.Fatalf("foreign keys: %v", err)
	}
	for _, statement := range []string{
		"SELECT key_value FROM digital_keys", "SELECT id FROM orders", "SELECT id FROM payments",
		"UPDATE digital_keys SET status = 'AVAILABLE', sold_at = NULL WHERE false",
		"UPDATE order_items SET product_name = 'untrusted' WHERE false",
	} {
		if _, err = f.runtime.Exec(t.Context(), statement); err == nil {
			t.Fatalf("unexpected runtime permission: %s", statement)
		}
	}
}

func sameReceipt(left, right *checkout.Receipt) bool {
	if left == nil || right == nil {
		return false
	}
	a, b := *left, *right
	a.Created, b.Created = a.Created.UTC(), b.Created.UTC()
	return a == b
}

func TestCheckoutOrderHistoryUsesAnExclusiveOwnerCursor(t *testing.T) {
	f := newTestCheckout(t)
	const purchases = checkout.OrderPageSize + 1
	offer := f.offer(t, "Checkout history seller", purchases)
	buyer := f.buyer(t, "history")
	var ids []string
	for range purchases {
		f.add(t, buyer, offer, 1)
		input := checkout.Confirm{Token: f.quote(t, buyer).Token, Payment: checkout.Success}
		result, err := f.service.Confirm(t.Context(), buyer, f.id(t, "SELECT gen_random_uuid()::text"), input)
		if err != nil || result.Order == nil {
			t.Fatalf("seed purchase through checkout: %v", err)
		}
		ids = append(ids, result.Order.ID)
	}

	first, err := f.store.History(t.Context(), buyer, "")
	if err != nil || len(first.Items) != checkout.OrderPageSize || first.NextCursor == nil ||
		first.Items[0].ID != ids[purchases-1] || *first.NextCursor != ids[1] {
		t.Fatalf("first history page does not match newest-first purchase order: %v", err)
	}
	second, err := f.store.History(t.Context(), buyer, *first.NextCursor)
	if err != nil || len(second.Items) != 1 || second.Items[0].ID != ids[0] || second.NextCursor != nil {
		t.Fatalf("second history page did not return the final purchase exactly once: %v", err)
	}
}
