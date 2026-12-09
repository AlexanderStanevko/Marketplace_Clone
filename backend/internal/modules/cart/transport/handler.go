package transport

import (
	"context"
	"errors"
	"net/http"
	"strings"
	"time"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/cart"
	auth "github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/identity/transport"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/httpserver"
)

const (
	cartPath     = "/api/v1/cart"
	itemsPath    = cartPath + "/items"
	offerIDParam = "offerId"
	offerPath    = itemsPath + "/{" + offerIDParam + "}"
)

type Service interface {
	Preview(context.Context, []cart.Item) (cart.State, error)
	Read(context.Context, string) (cart.State, error)
	Mutate(context.Context, string, cart.Mutation) (cart.Result, error)
}

type Handler struct {
	service Service
	auth    *auth.Handler
	timeout time.Duration
}

func New(service Service, auth *auth.Handler, timeout time.Duration) *Handler {
	return &Handler{service: service, auth: auth, timeout: timeout}
}

func (h *Handler) Routes(mux *http.ServeMux) {
	mux.HandleFunc(http.MethodPost+" "+cartPath+"/preview", h.bounded(h.preview))
	mux.HandleFunc(http.MethodGet+" "+cartPath, h.bounded(h.auth.RequireSession(h.read)))
	mux.HandleFunc(http.MethodPost+" "+itemsPath, h.secure(cart.Add))
	mux.HandleFunc(http.MethodPatch+" "+offerPath, h.secure(cart.Update))
	mux.HandleFunc(http.MethodDelete+" "+offerPath, h.secure(cart.Remove))
	mux.HandleFunc(http.MethodDelete+" "+itemsPath, h.secure(cart.Clear))
	mux.HandleFunc(http.MethodPost+" "+cartPath+"/merge", h.secure(cart.Merge))
}

func (h *Handler) bounded(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if r.URL.RawQuery != "" {
			httpserver.WriteError(w, httpserver.InvalidQuery)
			return
		}
		if h.service == nil {
			httpserver.WriteError(w, httpserver.ServiceUnavailable)
			return
		}
		ctx, cancel := context.WithTimeout(r.Context(), h.timeout)
		defer cancel()
		next(w, r.WithContext(ctx))
	}
}

func (h *Handler) preview(w http.ResponseWriter, r *http.Request) {
	raw, valid := body(w, r)
	items, ok := parseList(raw)
	if !valid || !ok {
		httpserver.WriteError(w, httpserver.ValidationError)
		return
	}
	state, err := h.service.Preview(r.Context(), items)
	write(w, state, err)
}

func (h *Handler) read(w http.ResponseWriter, r *http.Request) {
	access, _ := auth.CurrentSession(r.Context())
	state, err := h.service.Read(r.Context(), access.User.ID)
	write(w, state, err)
}

func (h *Handler) secure(action cart.Action) http.HandlerFunc {
	return h.bounded(h.auth.ProtectMutation(func(w http.ResponseWriter, r *http.Request) {
		mutation, ok := parseMutation(w, r, action)
		if !ok {
			httpserver.WriteError(w, httpserver.ValidationError)
			return
		}
		access, _ := auth.CurrentSession(r.Context())
		result, err := h.service.Mutate(r.Context(), access.User.ID, mutation)
		if mutation.Key != "" {
			write(w, result, err)
		} else {
			write(w, result.Cart, err)
		}
	}))
}

func parseMutation(w http.ResponseWriter, r *http.Request, action cart.Action) (cart.Mutation, bool) {
	mutation := cart.Mutation{Action: action}
	id := strings.ToLower(r.PathValue(offerIDParam))
	if action == cart.Remove || action == cart.Update {
		if !cart.ValidID(id) {
			return mutation, false
		}
	}
	if action == cart.Remove || action == cart.Clear {
		mutation.Items = []cart.Item{{OfferID: id}}
		return mutation, emptyBody(r) && len(r.Header.Values(idempotencyHeader)) == 0
	}
	keys := r.Header.Values(idempotencyHeader)
	if action == cart.Add || action == cart.Merge {
		if len(keys) != 1 || !cart.ValidID(strings.ToLower(keys[0])) {
			return mutation, false
		}
		mutation.Key = strings.ToLower(keys[0])
	} else if len(keys) != 0 {
		return mutation, false
	}
	raw, valid := body(w, r)
	if action == cart.Merge {
		items, ok := parseList(raw)
		mutation.Items = items
		return mutation, valid && ok && len(items) > 0
	}
	item, ok := parseItem(raw, id)
	mutation.Items = []cart.Item{item}
	return mutation, valid && ok
}

func write(w http.ResponseWriter, value any, err error) {
	switch {
	case err == nil:
		httpserver.WriteJSON(w, http.StatusOK, value)
	case errors.Is(err, cart.ErrInactive):
		httpserver.WriteError(w, httpserver.AuthenticationRequired)
	case errors.Is(err, cart.ErrMissing):
		httpserver.WriteError(w, httpserver.NotFound)
	case errors.Is(err, cart.ErrConflict):
		httpserver.WriteError(w, httpserver.IdempotencyConflict)
	case errors.Is(err, cart.ErrExpired):
		httpserver.WriteError(w, httpserver.IdempotencyExpired)
	case errors.Is(err, cart.ErrLimited):
		httpserver.WriteError(w, httpserver.CartLimitExceeded)
	case errors.Is(err, cart.ErrStock):
		httpserver.WriteError(w, httpserver.CartOfferUnavailable)
	default:
		httpserver.WriteError(w, httpserver.ServiceUnavailable)
	}
}
