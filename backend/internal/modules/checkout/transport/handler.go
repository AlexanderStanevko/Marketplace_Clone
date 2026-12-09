package transport

import (
	"context"
	"errors"
	"net/http"
	"time"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/cart"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/checkout"
	auth "github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/identity/transport"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/httpserver"
)

const (
	checkoutPath = "/api/v1/checkout"
	ordersPath   = "/api/v1/orders"
	orderIDParam = "orderId"
	orderPath    = ordersPath + "/{" + orderIDParam + "}"
)

type Purchases interface {
	Quote(context.Context, string) (checkout.Quote, error)
	Confirm(context.Context, string, string, checkout.Confirm) (checkout.Outcome, error)
}

type Orders interface {
	History(context.Context, string, string) (checkout.Page, error)
	Order(context.Context, string, string) (checkout.Detail, error)
	Keys(context.Context, string, string) ([]checkout.Key, error)
}

type Handler struct {
	purchases Purchases
	orders    Orders
	auth      *auth.Handler
	timeout   time.Duration
}

func New(purchases Purchases, orders Orders, identity *auth.Handler, timeout time.Duration) *Handler {
	return &Handler{purchases: purchases, orders: orders, auth: identity, timeout: timeout}
}

func (h *Handler) Routes(mux *http.ServeMux) {
	mux.HandleFunc(http.MethodPost+" "+checkoutPath+"/quote", h.bounded(h.auth.ProtectMutation(h.quote)))
	mux.HandleFunc(http.MethodPost+" "+checkoutPath+"/confirm", h.bounded(h.auth.ProtectMutation(h.confirm)))
	mux.HandleFunc(http.MethodGet+" "+ordersPath, h.bounded(h.auth.RequireSession(h.history)))
	mux.HandleFunc(http.MethodGet+" "+orderPath, h.bounded(h.auth.RequireSession(h.order)))
	mux.HandleFunc(http.MethodGet+" "+orderPath+"/keys", h.bounded(h.auth.RequireSession(h.keys)))
}

func (h *Handler) bounded(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		ctx, cancel := context.WithTimeout(r.Context(), h.timeout)
		defer cancel()
		next(w, r.WithContext(ctx))
	}
}

func buyer(r *http.Request) string {
	access, _ := auth.CurrentSession(r.Context())
	return access.User.ID
}

type response[T any] struct {
	Owner string `json:"ownerId"`
	Data  T      `json:"data"`
}

func write[T any](w http.ResponseWriter, owner string, value T, err error) {
	switch {
	case err == nil:
		httpserver.WriteJSON(w, http.StatusOK, response[T]{Owner: owner, Data: value})
	case errors.Is(err, checkout.ErrEmpty):
		httpserver.WriteError(w, httpserver.CartEmpty)
	case errors.Is(err, checkout.ErrCartChanged):
		httpserver.WriteError(w, httpserver.CartChanged)
	case errors.Is(err, checkout.ErrPrice):
		httpserver.WriteError(w, httpserver.PriceChanged)
	case errors.Is(err, checkout.ErrStock):
		httpserver.WriteError(w, httpserver.InsufficientStock)
	case errors.Is(err, checkout.ErrOffer):
		httpserver.WriteError(w, httpserver.OfferUnavailable)
	case errors.Is(err, checkout.ErrQuoteExpired):
		httpserver.WriteError(w, httpserver.CheckoutQuoteExpired)
	case errors.Is(err, checkout.ErrQuote):
		httpserver.WriteError(w, httpserver.InvalidCheckoutQuote)
	case errors.Is(err, checkout.ErrDecline):
		httpserver.WriteError(w, httpserver.PaymentDeclined)
	case errors.Is(err, checkout.ErrOrder):
		httpserver.WriteError(w, httpserver.NotFound)
	case errors.Is(err, cart.ErrInactive):
		httpserver.WriteError(w, httpserver.AuthenticationRequired)
	case errors.Is(err, cart.ErrConflict):
		httpserver.WriteError(w, httpserver.IdempotencyConflict)
	case errors.Is(err, cart.ErrExpired):
		httpserver.WriteError(w, httpserver.IdempotencyExpired)
	case errors.Is(err, cart.ErrLimited):
		httpserver.WriteError(w, httpserver.CartLimitExceeded)
	default:
		httpserver.WriteError(w, httpserver.ServiceUnavailable)
	}
}
