package transport

import (
	"context"
	"errors"
	"io"
	"net"
	"net/http"
	"time"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/identity"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/httpserver"
)

const (
	authPath          = "/api/v1/auth/"
	secureCookie      = "__Host-session"
	developmentCookie = "marketplace-dev-session"
)

type Service interface {
	Register(context.Context, string, string, string, string, string) (identity.Access, error)
	Login(context.Context, string, string, string, string) (identity.Access, error)
	Authenticate(context.Context, string) (identity.Access, error)
	Logout(context.Context, string) error
}

type Handler struct {
	service Service
	origin  string
	secure  bool
	timeout time.Duration
}

type userResponse struct {
	ID          string `json:"id"`
	Email       string `json:"email"`
	DisplayName string `json:"displayName"`
}
type sessionResponse struct {
	User userResponse `json:"user"`
	CSRF string       `json:"csrfToken"`
}

func New(service Service, origin string, secure bool, timeout time.Duration) *Handler {
	return &Handler{service: service, origin: origin, secure: secure, timeout: timeout}
}

func (h *Handler) Routes(mux *http.ServeMux) {
	mux.HandleFunc(http.MethodPost+" "+authPath+"register", h.bounded(h.requireOrigin(h.credentials(true))))
	mux.HandleFunc(http.MethodPost+" "+authPath+"login", h.bounded(h.requireOrigin(h.credentials(false))))
	mux.HandleFunc(http.MethodGet+" "+authPath+"me", h.bounded(h.RequireSession(h.me)))
	mux.HandleFunc(http.MethodPost+" "+authPath+"logout", h.bounded(h.ProtectMutation(h.logout)))
}

func (h *Handler) bounded(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if r.URL.RawQuery != "" {
			httpserver.WriteError(w, httpserver.InvalidQuery)
			return
		}
		ctx, cancel := context.WithTimeout(r.Context(), h.timeout)
		defer cancel()
		next(w, r.WithContext(ctx))
	}
}

func (h *Handler) credentials(register bool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		input, ok := readCredentials(w, r, register)
		if !ok {
			httpserver.WriteError(w, httpserver.ValidationError)
			return
		}
		ip, _, _ := net.SplitHostPort(r.RemoteAddr)
		var access identity.Access
		var err error
		status := http.StatusOK
		cookie := h.cookieToken(r)
		if register {
			access, err = h.service.Register(r.Context(), input["email"], input["displayName"], input["password"], ip, cookie)
			status = http.StatusCreated
		} else {
			access, err = h.service.Login(r.Context(), input["email"], input["password"], ip, cookie)
		}
		if err != nil {
			writeAuthError(w, err)
			return
		}
		http.SetCookie(w, h.cookie(access.Token, access.ExpiresAt, int(time.Until(access.ExpiresAt).Seconds())))
		writeSession(w, status, access)
	}
}

func (h *Handler) me(w http.ResponseWriter, r *http.Request) {
	access, _ := CurrentSession(r.Context())
	writeSession(w, http.StatusOK, access)
}

func (h *Handler) logout(w http.ResponseWriter, r *http.Request) {
	var body [1]byte
	if n, err := io.ReadFull(r.Body, body[:]); n != 0 || err != io.EOF {
		httpserver.WriteError(w, httpserver.ValidationError)
		return
	}
	if err := h.service.Logout(r.Context(), h.cookieToken(r)); err != nil {
		writeAuthError(w, err)
		return
	}
	http.SetCookie(w, h.cookie("", time.Unix(1, 0), -1))
	httpserver.WriteNoContent(w)
}

func writeSession(w http.ResponseWriter, status int, access identity.Access) {
	user := access.User
	httpserver.WriteJSON(w, status, sessionResponse{User: userResponse{ID: user.ID, Email: user.Email, DisplayName: user.DisplayName}, CSRF: access.CSRF})
}

func writeAuthError(w http.ResponseWriter, err error) {
	switch {
	case errors.Is(err, identity.ErrValidation):
		httpserver.WriteError(w, httpserver.ValidationError)
	case errors.Is(err, identity.ErrCredentials):
		httpserver.WriteError(w, httpserver.InvalidCredentials)
	case errors.Is(err, identity.ErrSession):
		httpserver.WriteError(w, httpserver.AuthenticationRequired)
	case errors.Is(err, identity.ErrRegistration):
		httpserver.WriteError(w, httpserver.RegistrationFailed)
	case errors.Is(err, identity.ErrLimited):
		httpserver.WriteError(w, httpserver.RateLimitExceeded)
	case errors.Is(err, identity.ErrUnavailable), errors.Is(err, context.DeadlineExceeded), errors.Is(err, context.Canceled):
		httpserver.WriteError(w, httpserver.ServiceUnavailable)
	default:
		httpserver.WriteError(w, httpserver.InternalError)
	}
}
