package httpserver_test

import (
	"bytes"
	"encoding/json"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/httpserver"
)

func TestRouterReturnsSafeJSONAndCorrelatesLogsForUnknownRoutes(t *testing.T) {
	var log bytes.Buffer
	router := httpserver.NewRouter(slog.New(slog.NewJSONHandler(&log, nil)))
	request := httptest.NewRequest(http.MethodGet, "/api/v1/missing?token=private-query-value", nil)
	request.Header.Set("X-Request-ID", "untrusted-caller-id")
	recorder := httptest.NewRecorder()

	router.ServeHTTP(recorder, request)

	var response struct {
		Error struct{ Code, Message, RequestID string }
	}
	if err := json.Unmarshal(recorder.Body.Bytes(), &response); err != nil {
		t.Fatal(err)
	}
	if recorder.Code != http.StatusNotFound || response.Error.Code != "NOT_FOUND" {
		t.Errorf("status and error code = %d %q, want 404 NOT_FOUND", recorder.Code, response.Error.Code)
	}
	if response.Error.Message == "" || strings.Contains(response.Error.Message, request.URL.Path) {
		t.Errorf("expected a safe message, got %q", response.Error.Message)
	}
	header := recorder.Header()
	if got := header.Get("Content-Type"); got != "application/json; charset=utf-8" {
		t.Errorf("content type = %q", got)
	}
	if got := header.Get("Cache-Control"); got != "no-store" {
		t.Errorf("cache control = %q", got)
	}
	id := header.Get("X-Request-ID")
	if id == "" || id == "untrusted-caller-id" || id != response.Error.RequestID || !strings.Contains(log.String(), id) {
		t.Error("expected a server-generated request ID in the header, error envelope and log")
	}
	if strings.Contains(log.String(), "private-query-value") || !strings.Contains(log.String(), `"status":404`) {
		t.Errorf("request log = %s", log.String())
	}
}
