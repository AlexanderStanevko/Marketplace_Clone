package transport

import (
	"bytes"
	"encoding/json"
	"net/http"
	"strings"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/cart"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/checkout"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/httpserver"
)

const (
	maxQuoteBody   = 256
	maxConfirmBody = checkout.MaxTokenSize + 256
)

func (h *Handler) quote(w http.ResponseWriter, r *http.Request) {
	raw, read := httpserver.ReadJSON(w, r, maxQuoteBody)
	_, valid := httpserver.ExactObject(json.NewDecoder(bytes.NewReader(raw)))
	if !read || !valid || r.URL.RawQuery != "" {
		httpserver.WriteError(w, httpserver.ValidationError)
		return
	}
	if h.purchases == nil {
		httpserver.WriteError(w, httpserver.ServiceUnavailable)
		return
	}
	owner := buyer(r)
	value, err := h.purchases.Quote(r.Context(), owner)
	write(w, owner, value, err)
}

func parseConfirm(w http.ResponseWriter, r *http.Request) (checkout.Confirm, string, bool) {
	var input checkout.Confirm
	key := r.Header.Values(httpserver.IdempotencyHeader)
	if len(key) != 1 || !cart.ValidID(strings.ToLower(key[0])) || r.URL.RawQuery != "" {
		return input, "", false
	}
	raw, read := httpserver.ReadJSON(w, r, maxConfirmBody)
	values, valid := httpserver.ExactObject(json.NewDecoder(bytes.NewReader(raw)), "quoteToken", "paymentSimulation")
	if !read || !valid || json.Unmarshal(values["quoteToken"], &input.Token) != nil ||
		json.Unmarshal(values["paymentSimulation"], &input.Payment) != nil ||
		input.Token == "" || len(input.Token) > checkout.MaxTokenSize ||
		(input.Payment != checkout.Success && input.Payment != checkout.Decline) {
		return input, "", false
	}
	return input, strings.ToLower(key[0]), true
}

func (h *Handler) confirm(w http.ResponseWriter, r *http.Request) {
	input, key, valid := parseConfirm(w, r)
	if !valid {
		httpserver.WriteError(w, httpserver.ValidationError)
		return
	}
	if h.purchases == nil {
		httpserver.WriteError(w, httpserver.ServiceUnavailable)
		return
	}
	owner := buyer(r)
	result, err := h.purchases.Confirm(r.Context(), owner, key, input)
	if err == nil && result.Declined {
		err = checkout.ErrDecline
	}
	write(w, owner, result.Order, err)
}
