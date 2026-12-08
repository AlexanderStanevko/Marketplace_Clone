package application

import (
	"errors"
	"fmt"
	"testing"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/cart"
)

func TestPartialMergePreservesExistingQuantityAndSnapshot(t *testing.T) {
	existing := []cart.StoredItem{{Item: cart.Item{OfferID: "a", Quantity: 4}, Initial: 90}}
	requested := []cart.Item{{OfferID: "a", Quantity: 3}, {OfferID: "b", Quantity: 1}}
	offers := map[string]cart.Offer{"a": {Price: 120, Stock: 5, Issue: cart.Available}}

	changes, result, err := plan(cart.Merge, requested, existing, offers)

	if err != nil || len(changes) != 1 || changes[0].Quantity != 5 || changes[0].Initial != 90 {
		t.Fatalf("unexpected changes: %v, %v", changes, err)
	}
	if result[0].Accepted != 1 || result[0].Rejected != 2 || *result[0].Reason != cart.InsufficientStock ||
		result[1].Accepted != 0 || *result[1].Reason != cart.OfferNotFound {
		t.Fatalf("unexpected merge report: %v", result)
	}
}

func TestLimitsAndUnavailableReductions(t *testing.T) {
	testLimit := func(used []cart.StoredItem, reason cart.Issue) {
		t.Helper()
		offers := map[string]cart.Offer{"new": {Price: 200, Stock: 10, Issue: cart.Available}}
		item := []cart.Item{{OfferID: "new", Quantity: 1}}
		if _, _, err := plan(cart.Add, item, used, offers); !errors.Is(err, cart.ErrLimited) {
			t.Fatalf("limit result: %v", err)
		}
		changes, result, err := plan(cart.Merge, item, used, offers)
		if err != nil || len(changes) != 0 || *result[0].Reason != reason {
			t.Fatalf("limit reason: %v, %v", result, err)
		}
	}
	distinct := make([]cart.StoredItem, cart.MaxOffers)
	for i := range distinct {
		distinct[i] = cart.StoredItem{Item: cart.Item{OfferID: fmt.Sprint(i), Quantity: 1}}
	}
	testLimit(distinct, cart.DistinctLimit)
	for i := range distinct[:10] {
		distinct[i].Quantity = 10
	}
	testLimit(distinct[:10], cart.TotalLimit)

	existing := []cart.StoredItem{{Item: cart.Item{OfferID: "b", Quantity: 4}, Initial: 250}}
	changes, _, err := plan(cart.Update, []cart.Item{{OfferID: "b", Quantity: 3}}, existing, nil)
	if err != nil || changes[0].Quantity != 3 || changes[0].Initial != 250 {
		t.Fatalf("unavailable reduction: %v, %v", changes, err)
	}
}
