package application

import (
	"context"
	"errors"
	"slices"
	"strings"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/cart"
)

type Store interface {
	Offers(context.Context, []string) (map[string]cart.Offer, error)
	Read(context.Context, string) (int64, []cart.StoredItem, map[string]cart.Offer, error)
	Change(context.Context, string, cart.Mutation, func(Transaction) error) error
}

type Transaction interface {
	Claim() (*cart.Outcome, error)
	Lock() (int64, []cart.StoredItem, error)
	Offers([]string, bool) (map[string]cart.Offer, error)
	Save([]cart.StoredItem, bool) (int64, error)
	Complete(cart.Outcome) error
}

type Service struct{ store Store }

func New(store Store) *Service { return &Service{store: store} }

func (s *Service) Preview(ctx context.Context, items []cart.Item) (cart.State, error) {
	stored := make([]cart.StoredItem, len(items))
	for i, item := range items {
		stored[i].Item = item
	}
	offers, err := s.store.Offers(ctx, offerIDs(stored))
	return project(0, stored, offers), err
}

func (s *Service) Read(ctx context.Context, buyer string) (cart.State, error) {
	version, items, offers, err := s.store.Read(ctx, buyer)
	state := project(version, items, offers)
	state.OwnerID = &buyer
	return state, err
}

const (
	failedLimit = "limit"
	failedStock = "stock"
)

func (s *Service) Mutate(ctx context.Context, buyer string, mutation cart.Mutation) (result cart.Result, err error) {
	mutation.Items = slices.Clone(mutation.Items)
	slices.SortFunc(mutation.Items, func(a, b cart.Item) int { return strings.Compare(a.OfferID, b.OfferID) })
	var outcome cart.Outcome
	err = s.store.Change(ctx, buyer, mutation, func(tx Transaction) error {
		record, err := tx.Claim()
		if err != nil {
			return err
		}
		if record != nil {
			outcome = *record
			result.Replayed = true
		} else {
			version, items, err := tx.Lock()
			if err != nil {
				return err
			}
			outcome, err = apply(tx, mutation, version, items)
			if err != nil {
				return err
			}
			if err = tx.Complete(outcome); err != nil {
				return err
			}
		}
		return nil
	})
	if err != nil {
		return result, err
	}
	switch outcome.Failure {
	case failedLimit:
		return result, cart.ErrLimited
	case failedStock:
		return result, cart.ErrStock
	}
	result.AppliedVersion = outcome.Version
	result.Merge = outcome.Merge
	result.Cart, err = s.Read(ctx, buyer)
	return result, err
}

func apply(tx Transaction, mutation cart.Mutation, version int64, items []cart.StoredItem) (cart.Outcome, error) {
	outcome := cart.Outcome{Version: version, Merge: []cart.MergeLine{}}
	var changes []cart.StoredItem
	clearAll := mutation.Action == cart.Clear && len(items) > 0
	switch mutation.Action {
	case cart.Remove:
		for _, line := range items {
			if line.OfferID == mutation.Items[0].OfferID {
				changes = append(changes, cart.StoredItem{Item: cart.Item{OfferID: line.OfferID}})
				break
			}
		}
	case cart.Add, cart.Merge, cart.Update:
		ids := make([]string, len(mutation.Items))
		for i, item := range mutation.Items {
			ids[i] = item.OfferID
		}
		offers, err := tx.Offers(ids, true)
		if err != nil {
			return outcome, err
		}
		changes, outcome.Merge, err = plan(mutation.Action, mutation.Items, items, offers)
		if mutation.Action == cart.Add {
			switch {
			case errors.Is(err, cart.ErrLimited):
				outcome.Failure, err = failedLimit, nil
			case errors.Is(err, cart.ErrStock):
				outcome.Failure, err = failedStock, nil
			}
		}
		if err != nil {
			return outcome, err
		}
	}
	if clearAll || len(changes) != 0 {
		next, err := tx.Save(changes, clearAll)
		outcome.Version = next
		return outcome, err
	}
	return outcome, nil
}

func offerIDs(items []cart.StoredItem) []string {
	ids := make([]string, len(items))
	for i, item := range items {
		ids[i] = item.OfferID
	}
	return ids
}
