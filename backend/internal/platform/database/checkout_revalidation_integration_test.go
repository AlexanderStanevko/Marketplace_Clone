//go:build integration

package database_test

import (
	"errors"
	"testing"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/checkout"
)

func TestCheckoutDeclineChangesAndFailureLeaveCartAndInventoryIntact(t *testing.T) {
	f := newTestCheckout(t)
	offer, buyer := f.offer(t, "Checkout rollback seller", 2), f.buyer(t, "rollback")
	f.add(t, buyer, offer, 1)
	quote := f.quote(t, buyer)
	key, retry := f.id(t, "SELECT gen_random_uuid()::text"), f.id(t, "SELECT gen_random_uuid()::text")
	input := checkout.Confirm{Token: quote.Token, Payment: checkout.Decline}
	declined, err := f.service.Confirm(t.Context(), buyer, key, input)
	if err != nil || !declined.Declined || declined.Order != nil {
		t.Fatalf("decline was not recorded: %v", err)
	}
	input.Payment = checkout.Success
	for _, price := range []int{checkoutTestAmount + 1, checkoutTestAmount - 1} {
		f.execute(t, "UPDATE offers SET price_minor = $1 WHERE id = $2", price, offer)
		if _, err = f.service.Confirm(t.Context(), buyer, retry, input); !errors.Is(err, checkout.ErrPrice) {
			t.Fatalf("price change was accepted: %v", err)
		}
	}
	f.execute(t, "UPDATE offers SET price_minor = $1 WHERE id = $2", checkoutTestAmount, offer)
	f.execute(t, "ALTER TABLE payments ADD CONSTRAINT test_checkout_rollback CHECK (amount_minor <> 87654) NOT VALID")
	if _, err = f.service.Confirm(t.Context(), buyer, retry, input); err == nil {
		t.Error("injected late payment failure should roll back")
	}
	f.execute(t, "ALTER TABLE payments DROP CONSTRAINT test_checkout_rollback")
	state, err := f.cart.Read(t.Context(), buyer)
	if err != nil || state.Quantity != 1 || state.Version != quote.Version ||
		f.id(t, "SELECT count(*)::text FROM digital_keys WHERE offer_id = $1 AND status = 'AVAILABLE'", offer) != "2" ||
		f.id(t, "SELECT count(*)::text FROM orders WHERE user_id = $1", buyer) != "0" ||
		f.id(t, "SELECT count(*)::text FROM idempotency_records WHERE user_id = $1 AND operation = 'CHECKOUT'", buyer) != "1" {
		t.Fatal("decline or failed purchase changed cart, inventory or orders")
	}
	f.add(t, buyer, offer, 1)
	if _, err = f.service.Confirm(t.Context(), buyer, retry, input); !errors.Is(err, checkout.ErrCartChanged) {
		t.Fatalf("changed cart was accepted: %v", err)
	}
	input.Token = f.quote(t, buyer).Token
	f.now = f.now.Add(checkout.QuoteLifetime)
	if _, err = f.service.Confirm(t.Context(), buyer, retry, input); !errors.Is(err, checkout.ErrQuoteExpired) {
		t.Fatalf("new attempt used expired quote: %v", err)
	}
	input.Token = "invalid"
	if _, err = f.service.Confirm(t.Context(), buyer, retry, input); !errors.Is(err, checkout.ErrQuote) {
		t.Fatalf("malformed quote was accepted: %v", err)
	}
	declined, err = f.service.Confirm(t.Context(), buyer, key, checkout.Confirm{Token: quote.Token, Payment: checkout.Decline})
	if err != nil || !declined.Declined {
		t.Fatalf("decline replay after expiration: %v", err)
	}
}
