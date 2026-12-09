package transport

import (
	"net/http"
	"net/url"
	"strings"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/cart"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/httpserver"
)

const maxHistoryQueryBytes = 128

func (h *Handler) history(w http.ResponseWriter, r *http.Request) {
	var before string
	if len(r.URL.RawQuery) > maxHistoryQueryBytes {
		httpserver.WriteError(w, httpserver.InvalidQuery)
		return
	}
	if r.URL.RawQuery != "" {
		values, err := url.ParseQuery(r.URL.RawQuery)
		list := values["before"]
		if err != nil || len(values) != 1 || len(list) != 1 || !cart.ValidID(strings.ToLower(list[0])) {
			httpserver.WriteError(w, httpserver.InvalidQuery)
			return
		}
		before = strings.ToLower(list[0])
	}
	if h.orders == nil {
		httpserver.WriteError(w, httpserver.ServiceUnavailable)
		return
	}
	owner := buyer(r)
	value, err := h.orders.History(r.Context(), owner, before)
	write(w, owner, value, err)
}

func (h *Handler) orderID(w http.ResponseWriter, r *http.Request) (string, bool) {
	id := strings.ToLower(r.PathValue(orderIDParam))
	if r.URL.RawQuery != "" || !cart.ValidID(id) {
		httpserver.WriteError(w, httpserver.ValidationError)
		return "", false
	}
	if h.orders == nil {
		httpserver.WriteError(w, httpserver.ServiceUnavailable)
		return "", false
	}
	return id, true
}

func (h *Handler) order(w http.ResponseWriter, r *http.Request) {
	if id, valid := h.orderID(w, r); valid {
		owner := buyer(r)
		value, err := h.orders.Order(r.Context(), owner, id)
		write(w, owner, value, err)
	}
}

func (h *Handler) keys(w http.ResponseWriter, r *http.Request) {
	if id, valid := h.orderID(w, r); valid {
		owner := buyer(r)
		value, err := h.orders.Keys(r.Context(), owner, id)
		write(w, owner, value, err)
	}
}
