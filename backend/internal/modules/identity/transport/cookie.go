package transport

import (
	"net/http"
	"time"
)

func (h *Handler) cookieName() string {
	if h.secure {
		return secureCookie
	}
	return developmentCookie
}

func (h *Handler) cookieToken(r *http.Request) string {
	cookies := r.CookiesNamed(h.cookieName())
	if len(cookies) != 1 {
		return ""
	}
	return cookies[0].Value
}

func (h *Handler) cookie(token string, expires time.Time, maxAge int) *http.Cookie {
	return &http.Cookie{Name: h.cookieName(), Value: token, Path: "/", Expires: expires.UTC(), MaxAge: maxAge,
		Secure: h.secure, HttpOnly: true, SameSite: http.SameSiteLaxMode}
}
