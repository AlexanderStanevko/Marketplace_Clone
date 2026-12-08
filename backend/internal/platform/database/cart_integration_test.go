//go:build integration

package database_test

import (
	"context"
	"errors"
	"sync"
	"testing"
	"time"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/cart"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/cart/application"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/cart/infrastructure"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/tooling/dbverify"
)

const (
	cartOffer        = "00000008-0000-4000-8000-000000000001"
	secondOffer      = "00000008-0000-4000-8000-000000000002"
	unavailableOffer = "00000008-0000-4000-8000-000000000005"
	cartKey          = "cbc10000-0000-4000-8000-000000000001"
	secondCartKey    = "cbc10000-0000-4000-8000-000000000002"
)

func TestCartServiceAgainstRestrictedPostgres(t *testing.T) {
	timeout := 5 * time.Second
	ctx := t.Context()
	owner := testDatabase(t, timeout)
	runtime := openIntegrationPool(t, dbverify.TestRuntimeURLEnv, timeout, 4)
	service := application.New(infrastructure.New(runtime, timeout))
	user := func(email string) string {
		var id string
		if err := owner.QueryRow(ctx, `INSERT INTO users (email, display_name, password_hash)
            VALUES ($1, 'Cart Test', '$argon2id$synthetic-only') RETURNING id::text`, email).Scan(&id); err != nil {
			t.Fatal(err)
		}
		return id
	}
	buyer, other := user("cart-buyer@example.invalid"), user("cart-other@example.invalid")
	read, err := service.Read(ctx, buyer)
	if err != nil || read.Quantity != 0 || read.Version != 0 {
		t.Fatalf("missing account cart: %+v, %v", read, err)
	}
	var cartCount int
	if err := owner.QueryRow(ctx, "SELECT count(*) FROM carts WHERE user_id = $1", buyer).Scan(&cartCount); err != nil || cartCount != 0 {
		t.Fatalf("reading created a cart: %d, %v", cartCount, err)
	}
	preview, err := service.Preview(ctx, []cart.Item{{OfferID: cartOffer, Quantity: 1}, {OfferID: unavailableOffer, Quantity: 1}})
	if err != nil || preview.Subtotal != 1500 || preview.Items[1].Availability != cart.OutOfStock || preview.Items[0].InitialPrice != nil {
		t.Fatalf("preview: %+v, %v", preview, err)
	}
	add := cart.Mutation{Action: cart.Add, Key: cartKey, Items: []cart.Item{{OfferID: cartOffer, Quantity: 1}}}
	addSecond := cart.Mutation{Action: cart.Add, Key: secondCartKey, Items: []cart.Item{{OfferID: cartOffer, Quantity: 1}}}
	var requests sync.WaitGroup
	errs := make(chan error, 3)
	for _, op := range []cart.Mutation{add, add, addSecond} {
		requests.Go(func() {
			_, err := service.Mutate(ctx, buyer, op)
			errs <- err
		})
	}
	requests.Wait()
	close(errs)
	for err := range errs {
		if err != nil {
			t.Fatal(err)
		}
	}
	read, err = service.Read(ctx, buyer)
	if err != nil || read.Quantity != 2 || read.Version != 2 {
		t.Fatalf("concurrent first add result: %+v, %v", read, err)
	}
	conflict := cart.Mutation{Action: cart.Add, Key: cartKey, Items: []cart.Item{{OfferID: cartOffer, Quantity: 2}}}
	if _, err := service.Mutate(ctx, buyer, conflict); !errors.Is(err, cart.ErrConflict) {
		t.Fatalf("payload change: %v", err)
	}
	merge := cart.Mutation{Action: cart.Merge, Key: cartKey, Items: []cart.Item{
		{OfferID: secondOffer, Quantity: 2}, {OfferID: unavailableOffer, Quantity: 1}, {OfferID: cartOffer, Quantity: 1},
	}}
	merged, err := service.Mutate(ctx, buyer, merge)
	if err != nil || merged.Cart.Quantity != 3 || merged.Cart.Version != 3 || len(merged.Merge) != 3 ||
		merged.Merge[0].Accepted != 0 || merged.Merge[1].Accepted != 1 || merged.Merge[1].Rejected != 1 ||
		merged.Merge[2].Accepted != 0 {
		t.Fatalf("partial merge: %+v, %v", merged, err)
	}
	if _, err := owner.Exec(ctx, "UPDATE offers SET price_minor = 1675 WHERE id = $1", cartOffer); err != nil {
		t.Fatal(err)
	}
	defer func() {
		restore, cancel := context.WithTimeout(context.WithoutCancel(ctx), timeout)
		defer cancel()
		if _, err := owner.Exec(restore, "UPDATE offers SET price_minor = 1500 WHERE id = $1", cartOffer); err != nil {
			t.Error(err)
		}
	}()
	update := cart.Mutation{Action: cart.Update, Items: []cart.Item{{OfferID: cartOffer, Quantity: 1}}}
	edited, err := service.Mutate(ctx, buyer, update)
	if err != nil || edited.Cart.Version != 4 || !edited.Cart.Items[0].PriceChanged || *edited.Cart.Items[0].InitialPrice != 1500 {
		t.Fatalf("price snapshot or decrease: %+v, %v", edited, err)
	}
	replayed, err := service.Mutate(ctx, buyer, merge)
	if err != nil || !replayed.Replayed || replayed.AppliedVersion != 3 || replayed.Cart.Version != 4 {
		t.Fatalf("historical replay: %+v, %v", replayed, err)
	}
	noop, err := service.Mutate(ctx, buyer, update)
	if err != nil || noop.Cart.Version != 4 {
		t.Fatalf("no-op changed version: %+v, %v", noop, err)
	}
	removed, err := service.Mutate(ctx, buyer, cart.Mutation{Action: cart.Remove, Items: []cart.Item{{OfferID: secondOffer}}})
	if err != nil || removed.Cart.Version != 5 || removed.Cart.Quantity != 1 {
		t.Fatalf("remove: %+v, %v", removed, err)
	}
	cleared, err := service.Mutate(ctx, buyer, cart.Mutation{Action: cart.Clear})
	if err != nil || cleared.Cart.Version != 6 || cleared.Cart.Quantity != 0 {
		t.Fatalf("clear: %+v, %v", cleared, err)
	}
	unrelated, err := service.Read(ctx, other)
	if err != nil || unrelated.Version != 0 || unrelated.Quantity != 0 {
		t.Fatalf("another account leaked: %+v, %v", unrelated, err)
	}
	preview, err = service.Preview(ctx, []cart.Item{{OfferID: cartOffer, Quantity: 2}})
	if err != nil || preview.Items[0].AvailableUnits != 2 {
		t.Fatalf("cart changed inventory: %+v, %v", preview, err)
	}
	if _, err := owner.Exec(ctx, `UPDATE idempotency_records SET
		created_at = statement_timestamp() - interval '25 hours',
		expires_at = statement_timestamp() - interval '1 hour'
		WHERE user_id = $1 AND operation = 'CART_ADD' AND idempotency_key = $2`, buyer, cartKey); err != nil {
		t.Fatal(err)
	}
	if _, err := service.Mutate(ctx, buyer, add); !errors.Is(err, cart.ErrExpired) {
		t.Fatalf("expired replay: %v", err)
	}
	if count, err := owner.Exec(ctx, readTestSQL(t, "maintenance", "expired_cart_replays.sql")); err != nil || count.RowsAffected() != 1 {
		t.Fatalf("expired replay cleanup: %v, %v", count, err)
	}
}
