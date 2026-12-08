package transport

import (
	"bytes"
	"encoding/json"
	"io"
	"mime"
	"net/http"
	"strings"
	"unicode/utf8"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/cart"
)

const (
	maxBody           = 8192
	idempotencyHeader = "Idempotency-Key"
)

// object enforces exact field names and rejects duplicates before decoding values.
func object(raw []byte, fields ...string) (map[string]json.RawMessage, bool) {
	decoder := json.NewDecoder(bytes.NewReader(raw))
	if token, err := decoder.Token(); token != json.Delim('{') || err != nil {
		return nil, false
	}
	values := make(map[string]json.RawMessage, len(fields))
	for decoder.More() {
		token, err := decoder.Token()
		field, ok := token.(string)
		if err != nil || !ok || !contains(fields, field) || values[field] != nil {
			return nil, false
		}
		var value json.RawMessage
		if decoder.Decode(&value) != nil || bytes.Equal(value, []byte("null")) {
			return nil, false
		}
		values[field] = value
	}
	if token, err := decoder.Token(); token != json.Delim('}') || err != nil || len(values) != len(fields) {
		return nil, false
	}
	_, err := decoder.Token()
	return values, err == io.EOF
}

func contains(fields []string, name string) bool {
	for _, field := range fields {
		if field == name {
			return true
		}
	}
	return false
}

func body(w http.ResponseWriter, r *http.Request) ([]byte, bool) {
	types := r.Header.Values("Content-Type")
	if len(types) != 1 {
		return nil, false
	}
	media, params, err := mime.ParseMediaType(types[0])
	if err != nil || media != "application/json" || (len(params) != 0 && (len(params) != 1 || params["charset"] != "utf-8")) {
		return nil, false
	}
	raw, err := io.ReadAll(http.MaxBytesReader(w, r.Body, maxBody))
	return raw, err == nil && utf8.Valid(raw)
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
