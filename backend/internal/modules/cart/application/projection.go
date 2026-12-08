package application

import "github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/cart"

func project(version int64, items []cart.StoredItem, offers map[string]cart.Offer) cart.State {
	state := cart.State{Items: make([]cart.Line, 0, len(items)), Version: version, Currency: cart.Currency}
	for _, item := range items {
		offer, found := offers[item.OfferID]
		line := cart.Line{Item: item.Item, Product: offer.Product, AvailableUnits: offer.Stock, Availability: offer.Issue}
		if !found {
			line.Availability = cart.OfferNotFound
		} else if offer.Issue == cart.Available && offer.Stock < int64(item.Quantity) {
			line.Availability = cart.InsufficientStock
		}
		if offer.Seller != "" {
			line.Seller = &offer.Seller
		}
		if item.Initial > 0 {
			line.InitialPrice = &item.Initial
		}
		if offer.Price > 0 {
			line.UnitPrice = &offer.Price
			// DB unit prices are bounded to 10^9, and validated carts have at most 100 units.
			total := offer.Price * int64(item.Quantity)
			line.LineTotal = &total
			line.PriceChanged = item.Initial > 0 && item.Initial != offer.Price
			if line.Availability == cart.Available {
				state.Subtotal += total
			}
		}
		state.Quantity += item.Quantity
		state.Items = append(state.Items, line)
	}
	return state
}
