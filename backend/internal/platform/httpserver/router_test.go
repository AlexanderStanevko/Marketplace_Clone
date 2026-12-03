package httpserver_test

import (
	"bytes"
	"encoding/json"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/AlexanderStanevko/Web_Shop/backend/internal/modules/health"
	"github.com/AlexanderStanevko/Web_Shop/backend/internal/platform/httpserver"
)

func TestHealthEndpointsReturnLivenessAndLogSafeRequestMetadata(t *testing.T) {
	for _, path := range []string{"/api/v1/health", "/healthz"} {
		t.Run(path, func(t *testing.T) {
			var log bytes.Buffer
			router := httpserver.NewRouter(slog.New(slog.NewJSONHandler(&log, nil)), http.HandlerFunc(health.Handler))
			request := httptest.NewRequest(http.MethodGet, path+"?token=private-query-value", nil)
			request.Header.Set("X-Request-ID", "untrusted-caller-id")
			recorder := httptest.NewRecorder()

			router.ServeHTTP(recorder, request)

			if recorder.Code != http.StatusOK || recorder.Body.String() != `{"status":"ok"}` {
				t.Errorf("response = %d %s", recorder.Code, recorder.Body)
			}
			header := recorder.Header()
			if got := header.Get("Content-Type"); got != "application/json; charset=utf-8" {
				t.Errorf("content type = %q", got)
			}
			if got := header.Get("Cache-Control"); got != "no-store" {
				t.Errorf("cache control = %q", got)
			}
			id := header.Get("X-Request-ID")
			if id == "" || id == "untrusted-caller-id" || !strings.Contains(log.String(), id) {
				t.Error("expected a server-generated request ID in both response and request log")
			}
			if strings.Contains(log.String(), "private-query-value") || !strings.Contains(log.String(), `"status":200`) {
				t.Errorf("request log = %s", log.String())
			}
		})
	}
}

func TestRouterReturnsSafeJSONForUnknownRoutesAndUnsupportedMethods(t *testing.T) {
	router := httpserver.NewRouter(slog.New(slog.DiscardHandler), http.HandlerFunc(health.Handler))
	tests := []struct {
		name, method, path, code, allow string
		status                          int
	}{
		{"unknown endpoint", "GET", "/api/v1/missing", "NOT_FOUND", "", http.StatusNotFound},
		{"unsupported health method", "POST", "/api/v1/health", "METHOD_NOT_ALLOWED", "GET, HEAD", http.StatusMethodNotAllowed},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			request := httptest.NewRequest(tt.method, tt.path, nil)
			recorder := httptest.NewRecorder()
			var response struct {
				Error struct{ Code, Message, RequestID string }
			}

			router.ServeHTTP(recorder, request)

			if err := json.Unmarshal(recorder.Body.Bytes(), &response); err != nil {
				t.Fatal(err)
			}
			if recorder.Code != tt.status || response.Error.Code != tt.code {
				t.Errorf("status and error code = %d %q, want %d %q", recorder.Code, response.Error.Code, tt.status, tt.code)
			}
			if response.Error.RequestID == "" || response.Error.RequestID != recorder.Header().Get("X-Request-ID") {
				t.Error("error envelope should contain the response request ID")
			}
			if response.Error.Message == "" || strings.Contains(response.Error.Message, tt.path) {
				t.Errorf("expected a safe message, got %q", response.Error.Message)
			}
			if got := recorder.Header().Get("Allow"); got != tt.allow {
				t.Errorf("Allow = %q, want %q", got, tt.allow)
			}
		})
	}
}
