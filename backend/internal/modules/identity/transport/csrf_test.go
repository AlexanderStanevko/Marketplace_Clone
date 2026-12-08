package transport

import (
	"bytes"
	"encoding/json"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/identity"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/httpserver"
)

func TestRegistrationOriginBehindHTTPSProxy(t *testing.T) {
	const origin = "https://marketplace.example.invalid"
	const otherOrigin = "https://other.example.invalid"
	const unrelatedHeader = "synthetic-unauthenticated-value"
	const input = `{"email":"buyer@example.invalid","displayName":"Test Buyer","password":"one long test password"}`
	service := &testService{access: identity.Access{
		Token: "opaque-cookie-fixture", CSRF: "session-csrf-fixture",
		Session: identity.Session{ExpiresAt: time.Now().Add(time.Hour)},
	}}

	for _, test := range []struct {
		name, configured string
		origins          []string
		status           int
		rejection        httpserver.CSRFRejection
	}{
		{"fresh browser", origin, []string{origin}, http.StatusCreated, ""},
		{"missing origin", origin, nil, http.StatusForbidden, httpserver.CSRFOriginMissing},
		{"duplicate origins", origin, []string{origin, origin}, http.StatusForbidden, httpserver.CSRFOriginMultiple},
		{"foreign origin", origin, []string{otherOrigin}, http.StatusForbidden, httpserver.CSRFOriginMismatch},
		{"different configured hostname", otherOrigin, []string{origin}, http.StatusForbidden, httpserver.CSRFOriginMismatch},
	} {
		t.Run(test.name, func(t *testing.T) {
			var output bytes.Buffer
			logger := slog.New(slog.NewJSONHandler(&output, nil))
			router := httpserver.NewRouter(logger, New(service, test.configured, true, time.Second).Routes)
			request := httptest.NewRequest(http.MethodPost, "http://proxy-upstream.invalid"+authPath+"register", strings.NewReader(input))
			request.Header.Set("Content-Type", "application/json")
			request.Header.Set("X-Forwarded-Proto", "https")
			request.Header.Set("X-Forwarded-Host", "marketplace.example.invalid")
			request.Header.Set("X-Request-ID", unrelatedHeader)
			for _, value := range test.origins {
				request.Header.Add("Origin", value)
			}
			response := httptest.NewRecorder()

			router.ServeHTTP(response, request)

			var log struct {
				RequestID string                   `json:"request_id"`
				Rejection httpserver.CSRFRejection `json:"csrf_rejection"`
			}
			if err := json.Unmarshal(output.Bytes(), &log); err != nil {
				t.Fatal(err)
			}
			if response.Code != test.status || log.Rejection != test.rejection ||
				log.RequestID == "" || response.Header().Get("X-Request-ID") != log.RequestID {
				t.Fatal("unexpected response or request log")
			}
			for _, value := range []string{unrelatedHeader, origin, otherOrigin, service.access.Token, service.access.CSRF} {
				if strings.Contains(output.String(), value) {
					t.Fatal("registration diagnostics disclosed request or response data")
				}
			}
			if test.rejection != "" {
				var body struct {
					Error struct{ Code, RequestID string }
				}
				if err := json.Unmarshal(response.Body.Bytes(), &body); err != nil ||
					body.Error.Code != "CSRF_VALIDATION_FAILED" || body.Error.RequestID != log.RequestID ||
					strings.Contains(response.Body.String(), "csrf_rejection") {
					t.Fatal("expected the safe correlated public error")
				}
			} else if !strings.Contains(response.Header().Get("Set-Cookie"), "; Secure") ||
				!strings.Contains(response.Body.String(), service.access.CSRF) {
				t.Fatal("expected a secure cookie and the new session's CSRF token")
			}
		})
	}
}
