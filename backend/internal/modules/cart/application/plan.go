package application

import "github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/cart"

type quantities struct {
	items map[string]cart.StoredItem
	total int
}

func quantitiesOf(items []cart.StoredItem) quantities {
	q := quantities{items: make(map[string]cart.StoredItem, len(items))}
	for _, item := range items {
		q.items[item.OfferID] = item
		q.total += item.Quantity
	}
	return q
}

func (q quantities) room(id string, offer cart.Offer) (int, cart.Issue) {
	if offer.Issue == "" {
		return 0, cart.OfferNotFound
	}
	if offer.Issue != cart.Available {
		return 0, offer.Issue
	}
	current := q.items[id].Quantity
	if current == 0 && len(q.items) >= cart.MaxOffers {
		return 0, cart.DistinctLimit
	}
	room, reason := cart.MaxQuantity-current, cart.OfferLimit
	if stock := int(min(offer.Stock, cart.MaxQuantity)) - current; stock < room {
		room, reason = stock, cart.InsufficientStock
	}
	if total := cart.MaxUnits - q.total; total < room {
		room, reason = total, cart.TotalLimit
	}
	return max(0, room), reason
}

func plan(action cart.Action, input []cart.Item, existing []cart.StoredItem, offers map[string]cart.Offer) ([]cart.StoredItem, []cart.MergeLine, error) {
	q := quantitiesOf(existing)
	changes := make([]cart.StoredItem, 0, len(input))
	report := make([]cart.MergeLine, 0, len(input))
	for _, item := range input {
		current := q.items[item.OfferID]
		delta := item.Quantity
		if action == cart.Update {
			if current.Quantity == 0 {
				return nil, nil, cart.ErrMissing
			}
			delta -= current.Quantity
		}
		if delta > 0 {
			room, reason := q.room(item.OfferID, offers[item.OfferID])
			if action == cart.Merge {
				accepted := min(room, delta)
				line := cart.MergeLine{OfferID: item.OfferID, Accepted: accepted, Rejected: delta - accepted}
				if line.Rejected > 0 {
					line.Reason = &reason
				}
				report = append(report, line)
				delta = accepted
			} else if delta > room {
				switch reason {
				case cart.OfferLimit, cart.DistinctLimit, cart.TotalLimit:
					return nil, nil, cart.ErrLimited
				default:
					return nil, nil, cart.ErrStock
				}
			}
		}
		if delta != 0 {
			next := cart.StoredItem{Item: cart.Item{OfferID: item.OfferID, Quantity: current.Quantity + delta}, Initial: current.Initial}
			if next.Initial == 0 {
				next.Initial = offers[item.OfferID].Price
			}
			q.items[item.OfferID] = next
			q.total += delta
			changes = append(changes, next)
		}
	}
	return changes, report, nil
}
