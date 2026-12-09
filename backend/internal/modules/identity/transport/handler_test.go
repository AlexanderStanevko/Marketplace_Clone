package transport

import (
	"context"
	"crypto/sha256"
	"encoding/base64"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/identity"
)

type testService struct {
	access  identity.Access
	logouts int
	loginIP string
}

func (s *testService) Register(context.Context, string, string, string, string, string) (identity.Access, error) {
	return s.access, nil
}
func (s *testService) Login(_ context.Context, _, _, ip, _ string) (identity.Access, error) {
	s.loginIP = ip
	return s.access, nil
}
func (s *testService) Authenticate(_ context.Context, cookie string) (identity.Access, error) {
	if cookie == s.access.Token {
		return s.access, nil
	}
	return identity.Access{}, identity.ErrSession
}
func (s *testService) Logout(context.Context, string) error { s.logouts++; return nil }

func TestProductionCookieAndOriginValidation(t *testing.T) {
	const origin = "https://marketplace.example.invalid"
	service := &testService{access: identity.Access{Token: "opaque-fixture", Session: identity.Session{ExpiresAt: time.Now().Add(7 * 24 * time.Hour)}}}
	mux := http.NewServeMux()
	New(service, origin, true, time.Second).Routes(mux)

	for _, tc := range []struct {
		origins []string
		status  int
	}{
		{nil, http.StatusForbidden},
		{[]string{origin, origin}, http.StatusForbidden},
		{[]string{origin + ".other.invalid"}, http.StatusForbidden},
		{[]string{origin}, http.StatusOK},
	} {
		req := httptest.NewRequest(http.MethodPost, authPath+"login", strings.NewReader(`{"email":"buyer@example.invalid","password":"one long test password"}`))
		req.Header.Set("Content-Type", "application/json")
		for _, value := range tc.origins {
			req.Header.Add("Origin", value)
		}
		recorder := httptest.NewRecorder()
		mux.ServeHTTP(recorder, req)
		response := recorder.Result()
		response.Body.Close()
		if response.StatusCode != tc.status || response.Header.Get("Cache-Control") != "no-store" {
			t.Fatal("incorrect origin handling")
		}
		if tc.status != http.StatusOK {
			continue
		}
		cookies := response.Cookies()
		if len(cookies) != 1 {
			t.Fatal("expected one session cookie")
		}
		c := cookies[0]
		if c.Name != secureCookie || !c.Secure || !c.HttpOnly || c.SameSite != http.SameSiteLaxMode || c.Path != "/" ||
			c.Domain != "" || c.MaxAge < 604798 || c.MaxAge > 604800 {
			t.Fatal("incorrect production cookie flags or expiry")
		}
	}
}

func TestLogoutRequiresCurrentSessionAndCSRF(t *testing.T) {
	const origin = "http://127.0.0.1:5173"
	token := base64.RawURLEncoding.EncodeToString(make([]byte, 32))
	service := &testService{access: identity.Access{Token: "opaque-fixture", Session: identity.Session{CSRFDigest: sha256.Sum256([]byte(token))}}}
	mux := http.NewServeMux()
	New(service, origin, false, time.Second).Routes(mux)

	for _, tc := range []struct {
		cookie bool
		csrf   string
		status int
	}{
		{false, token, http.StatusUnauthorized},
		{true, "", http.StatusForbidden},
		{true, "wrong", http.StatusForbidden},
		{true, token, http.StatusNoContent},
	} {
		req := httptest.NewRequest(http.MethodPost, authPath+"logout", nil)
		req.Header.Set("Origin", origin)
		req.Header.Set(csrfHeader, tc.csrf)
		if tc.cookie {
			req.AddCookie(&http.Cookie{Name: developmentCookie, Value: service.access.Token})
		}
		recorder := httptest.NewRecorder()
		mux.ServeHTTP(recorder, req)
		if recorder.Code != tc.status || recorder.Header().Get("Cache-Control") != "no-store" {
			t.Fatalf("unexpected logout status: %d", recorder.Code)
		}
	}
	if service.logouts != 1 {
		t.Fatal("rejected requests reached logout")
	}
}

func TestLoginRateLimitUsesImmediatePeer(t *testing.T) {
	const origin = "https://marketplace.example.invalid"
	const peer = "198.51.100.10"
	service := &testService{}
	mux := http.NewServeMux()
	New(service, origin, true, time.Second).Routes(mux)
	req := httptest.NewRequest(http.MethodPost, authPath+"login",
		strings.NewReader(`{"email":"buyer@example.invalid","password":"one long test password"}`))
	req.RemoteAddr = peer + ":43210"
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Origin", origin)
	req.Header.Set("X-Forwarded-For", "203.0.113.11")
	req.Header.Set("X-Real-IP", "203.0.113.12")
	req.Header.Set("CF-Connecting-IP", "203.0.113.13")

	response := httptest.NewRecorder()
	mux.ServeHTTP(response, req)

	if response.Code != http.StatusOK || service.loginIP != peer {
		t.Fatal("login did not use the immediate peer")
	}
}
