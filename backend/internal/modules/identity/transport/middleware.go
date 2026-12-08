package transport

import (
	"context"
	"net/http"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/identity"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/identity/application"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/httpserver"
)

const csrfHeader = "X-CSRF-Token"

type sessionKey struct{}

func CurrentSession(ctx context.Context) (identity.Access, bool) {
	access, ok := ctx.Value(sessionKey{}).(identity.Access)
	return access, ok
}

func (h *Handler) RequireSession(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if h.service == nil {
			httpserver.WriteError(w, httpserver.ServiceUnavailable)
			return
		}
		access, err := h.service.Authenticate(r.Context(), h.cookieToken(r))
		if err != nil {
			writeAuthError(w, err)
			return
		}
		next(w, r.WithContext(context.WithValue(r.Context(), sessionKey{}, access)))
	}
}

func (h *Handler) ProtectMutation(next http.HandlerFunc) http.HandlerFunc {
	return h.requireOrigin(h.RequireSession(func(w http.ResponseWriter, r *http.Request) {
		access, _ := CurrentSession(r.Context())
		values := r.Header.Values(csrfHeader)
		switch {
		case len(values) == 0:
			httpserver.WriteCSRFError(w, httpserver.CSRFTokenMissing)
		case len(values) > 1:
			httpserver.WriteCSRFError(w, httpserver.CSRFTokenMultiple)
		case !application.ValidCSRF(access.Session, values[0]):
			httpserver.WriteCSRFError(w, httpserver.CSRFTokenInvalid)
		default:
			next(w, r)
		}
	}))
}

func (h *Handler) requireOrigin(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if h.service == nil {
			httpserver.WriteError(w, httpserver.ServiceUnavailable)
			return
		}
		origins := r.Header.Values("Origin")
		switch {
		case len(origins) == 0:
			httpserver.WriteCSRFError(w, httpserver.CSRFOriginMissing)
		case len(origins) > 1:
			httpserver.WriteCSRFError(w, httpserver.CSRFOriginMultiple)
		case h.origin == "" || origins[0] != h.origin:
			httpserver.WriteCSRFError(w, httpserver.CSRFOriginMismatch)
		default:
			next(w, r)
		}
	}
}
