package exchangerates

import (
	"bytes"
	"context"
	"errors"
	"io"
	"log/slog"
	"net/http"
	"strings"
	"testing"
	"time"
)

func TestRefreshDiagnosticsThrottleAndRecoverWithSnapshotStatus(t *testing.T) {
	var logs bytes.Buffer
	cache := New(slog.New(slog.NewJSONHandler(&logs, nil)))
	now := fixtureTime
	cache.clock = func() time.Time { return now }
	body := fixture
	cache.client.Transport = transportFunc(func(*http.Request) (*http.Response, error) {
		return feedResponse(body), nil
	})
	cache.refresh(t.Context())
	body = "untrusted fixture content"

	cache.refresh(t.Context())
	cache.refresh(t.Context())
	now = now.Add(failureLogInterval)
	cache.refresh(t.Context())
	body = fixture
	cache.refresh(t.Context())
	cache.refresh(t.Context())

	output := logs.String()
	for _, field := range []string{
		`"category":"invalid_response"`, `"has_snapshot":true`, `"snapshot_usable":true`,
		`"snapshot_age_seconds":64800`, `"snapshot_age_seconds":86400`,
	} {
		if !strings.Contains(output, field) {
			t.Errorf("missing sanitized field %s", field)
		}
	}
	if strings.Count(output, "refresh failed") != 2 || strings.Count(output, "refresh recovered") != 1 ||
		strings.Contains(output, "untrusted fixture content") {
		t.Fatal("expected throttled, sanitized failures and one recovery")
	}
}

func TestProviderTimeoutAndShutdownCancellationHaveDistinctDiagnostics(t *testing.T) {
	var logs bytes.Buffer
	cache := New(slog.New(slog.NewJSONHandler(&logs, nil)))
	cache.client.Timeout = 10 * time.Millisecond
	cache.client.Transport = transportFunc(func(req *http.Request) (*http.Response, error) {
		<-req.Context().Done()
		return nil, req.Context().Err()
	})

	canceled, cancel := context.WithCancel(t.Context())
	cancel()
	cache.refresh(canceled)
	if logs.Len() != 0 {
		t.Fatal("shutdown cancellation must not be logged as a provider failure")
	}

	cache.refresh(t.Context())
	if !strings.Contains(logs.String(), `"category":"timeout"`) ||
		!strings.Contains(logs.String(), `"has_snapshot":false`) ||
		strings.Contains(logs.String(), feedURL) {
		t.Fatal("expected only sanitized provider timeout information")
	}
}

func TestRefreshDiagnosticsClassifyHTTPAndTransportFailures(t *testing.T) {
	tests := []struct {
		name      string
		transport transportFunc
	}{
		{"http_status", func(*http.Request) (*http.Response, error) {
			return &http.Response{StatusCode: http.StatusServiceUnavailable, Body: io.NopCloser(strings.NewReader("private provider body"))}, nil
		}},
		{"transport", func(*http.Request) (*http.Response, error) { return nil, errors.New("private transport error") }},
	}
	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			var logs bytes.Buffer
			cache := New(slog.New(slog.NewJSONHandler(&logs, nil)))
			cache.client.Transport = test.transport

			cache.refresh(t.Context())

			if !strings.Contains(logs.String(), `"category":"`+test.name+`"`) || strings.Contains(logs.String(), "private") {
				t.Fatal("expected only sanitized failure category")
			}
		})
	}
}
