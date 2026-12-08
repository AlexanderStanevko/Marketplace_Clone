package transport

import (
	"bytes"
	"encoding/json"
	"io"
	"net/http"
	"strings"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/cart"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/httpserver"
)

const (
	maxBody           = 8192
	idempotencyHeader = httpserver.IdempotencyHeader
)

// object enforces exact field names and rejects duplicates before decoding values.
func object(raw []byte, fields ...string) (map[string]json.RawMessage, bool) {
	return httpserver.ExactObject(json.NewDecoder(bytes.NewReader(raw)), fields...)
}

func body(w http.ResponseWriter, r *http.Request) ([]byte, bool) {
	return httpserver.ReadJSON(w, r, maxBody)
}

func emptyBody(r *http.Request) bool {
	var first [1]byte
	n, err := r.Body.Read(first[:])
	return n == 0 && err == io.EOF
}

func parseItem(raw []byte, pathID string) (cart.Item, bool) {
	fields := []string{"quantity"}
	if pathID == "" {
		fields = append(fields, "offerId")
	}
	values, ok := object(raw, fields...)
	item := cart.Item{OfferID: pathID}
	if !ok || json.Unmarshal(values["quantity"], &item.Quantity) != nil ||
		item.Quantity < cart.MinQuantity || item.Quantity > cart.MaxQuantity {
		return cart.Item{}, false
	}
	if pathID == "" && json.Unmarshal(values["offerId"], &item.OfferID) != nil {
		return cart.Item{}, false
	}
	item.OfferID = strings.ToLower(item.OfferID)
	return item, cart.ValidID(item.OfferID)
}

func parseList(raw []byte) ([]cart.Item, bool) {
	values, ok := object(raw, "items")
	var rows []json.RawMessage
	if !ok || json.Unmarshal(values["items"], &rows) != nil || len(rows) > cart.MaxOffers {
		return nil, false
	}
	items := make([]cart.Item, 0, len(rows))
	seen := make(map[string]bool, len(rows))
	total := 0
	for _, row := range rows {
		item, ok := parseItem(row, "")
		if !ok || seen[item.OfferID] {
			return nil, false
		}
		total += item.Quantity
		seen[item.OfferID] = true
		items = append(items, item)
	}
	return items, total <= cart.MaxUnits
}
