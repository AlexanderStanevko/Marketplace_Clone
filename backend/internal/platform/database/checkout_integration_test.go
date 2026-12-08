//go:build integration

package database_test

import (
	"context"
	"errors"
	"fmt"
	"sync"
	"testing"
	"time"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/cart"
	cartapp "github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/cart/application"
	cartstore "github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/cart/infrastructure"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/checkout"
	checkoutapp "github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/checkout/application"
	checkoutstore "github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/checkout/infrastructure"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/tooling/dbverify"
	"github.com/jackc/pgx/v5/pgxpool"
)

const checkoutTestAmount = 87654

type testCheckout struct {
	owner, runtime *pgxpool.Pool
	cart           *cartapp.Service
	store          *checkoutstore.Store
	service        *checkoutapp.Service
	now            time.Time
}

func newTestCheckout(t *testing.T) *testCheckout {
	const timeout = 5 * time.Second
	owner := testDatabase(t, timeout)
	runtime := openIntegrationPool(t, dbverify.TestRuntimeURLEnv, timeout, 4)
	store := checkoutstore.New(runtime, timeout)
	fixture := &testCheckout{owner: owner, runtime: runtime, store: store, now: time.Now().UTC(),
		cart: cartapp.New(cartstore.New(runtime, timeout))}
	fixture.service = checkoutapp.New(store, [32]byte{42}, func() time.Time { return fixture.now })
	return fixture
}

func (f *testCheckout) id(t *testing.T, sql string, args ...any) string {
	t.Helper()
	var id string
	if err := f.owner.QueryRow(t.Context(), sql, args...).Scan(&id); err != nil {
		t.Fatal(err)
	}
	return id
}

func (f *testCheckout) execute(t *testing.T, sql string, args ...any) {
	t.Helper()
	if _, err := f.owner.Exec(t.Context(), sql, args...); err != nil {
		t.Fatal(err)
	}
}

func (f *testCheckout) buyer(t *testing.T, name string) string {
	return f.id(t, `INSERT INTO users (email, display_name, password_hash)
    VALUES ($1, 'Checkout Test', '$argon2id$synthetic-only') RETURNING id::text`, name+"@checkout.example.invalid")
}

func (f *testCheckout) offer(t *testing.T, name string, stock int) string {
	seller := f.id(t, "INSERT INTO sellers (name) VALUES ($1) RETURNING id::text", name)
	offer := f.id(t, `INSERT INTO offers (product_id, seller_id, price_minor)
    SELECT product_id, $1, $2 FROM offers WHERE id = $3 RETURNING id::text`, seller, checkoutTestAmount, cartOffer)
	for number := 1; number <= stock; number++ {
		f.execute(t, "INSERT INTO digital_keys (offer_id, key_value) VALUES ($1, $2)", offer,
			fmt.Sprintf("SYNTHETIC-CHECKOUT-%s-%d", offer, number))
	}
	t.Cleanup(func() {
		ctx, cancel := context.WithTimeout(context.WithoutCancel(t.Context()), time.Second)
		defer cancel()
		if _, err := f.owner.Exec(ctx, "UPDATE offers SET status = 'INACTIVE' WHERE id = $1", offer); err != nil {
			t.Error(err)
		}
	})
	return offer
}

func (f *testCheckout) add(t *testing.T, buyer, offer string, quantity int) {
	t.Helper()
	key := f.id(t, "SELECT gen_random_uuid()::text")
	result, err := f.cart.Mutate(t.Context(), buyer, cart.Mutation{Action: cart.Add, Key: key,
		Items: []cart.Item{{OfferID: offer, Quantity: quantity}}})
	if err != nil || len(result.Cart.Items) == 0 {
		t.Fatalf("cart setup failed: %v", err)
	}
}

func (f *testCheckout) quote(t *testing.T, buyer string) checkout.Quote {
	t.Helper()
	quote, err := f.service.Quote(t.Context(), buyer)
	if err != nil {
		t.Fatalf("quote failed: %v", err)
	}
	return quote
}

func confirmTogether(f *testCheckout, ctx context.Context, buyers, keys []string, inputs []checkout.Confirm) ([]checkout.Outcome, []error) {
	var group sync.WaitGroup
	start := make(chan struct{})
	results := make([]checkout.Outcome, len(buyers))
	failures := make([]error, len(buyers))
	for i := range buyers {
		group.Go(func() {
			<-start
			results[i], failures[i] = f.service.Confirm(ctx, buyers[i], keys[i], inputs[i])
		})
	}
	close(start)
	group.Wait()
	return results, failures
}

func TestCheckoutCompetingBuyersAllocateLastKeyOnce(t *testing.T) {
	f := newTestCheckout(t)
	offer := f.offer(t, "Checkout last key", 1)
	buyers := []string{f.buyer(t, "last-first"), f.buyer(t, "last-second")}
	keys := make([]string, len(buyers))
	inputs := make([]checkout.Confirm, len(buyers))
	for i, buyer := range buyers {
		f.add(t, buyer, offer, 1)
		keys[i] = f.id(t, "SELECT gen_random_uuid()::text")
		inputs[i] = checkout.Confirm{Token: f.quote(t, buyer).Token, Payment: checkout.Success}
	}

	results, failures := confirmTogether(f, t.Context(), buyers, keys, inputs)

	if failures[0] != nil {
		failures[0], failures[1] = failures[1], failures[0]
		results[0], results[1] = results[1], results[0]
	}
	if failures[0] != nil || results[0].Order == nil || !errors.Is(failures[1], checkout.ErrStock) || results[1].Order != nil {
		t.Fatalf("expected one purchase and one stock failure: %+v", failures)
	}
}
