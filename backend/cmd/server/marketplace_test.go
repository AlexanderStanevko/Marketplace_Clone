package main

import (
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"
)

func TestMarketplaceDeadlinePropagatesToRequestWork(t *testing.T) {
	tests := []struct {
		name        string
		budget      time.Duration
		cancelEarly bool
		want        error
	}{
		{"request budget", 15 * time.Millisecond, false, context.DeadlineExceeded},
		{"caller cancellation", time.Second, true, context.Canceled},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			parent, cancel := context.WithCancel(t.Context())
			defer cancel()
			request := httptest.NewRequestWithContext(parent, http.MethodGet, "/", nil)
			var actual error
			handler := withMarketplaceDeadline(tt.budget, func(_ http.ResponseWriter, r *http.Request) {
				if deadline, ok := r.Context().Deadline(); !ok || time.Until(deadline) > tt.budget {
					t.Fatal("request did not receive the bounded deadline")
				}
				if tt.cancelEarly {
					cancel()
				}
				<-r.Context().Done()
				actual = r.Context().Err()
			})

			handler.ServeHTTP(httptest.NewRecorder(), request)

			if !errors.Is(actual, tt.want) {
				t.Fatalf("context error = %v, want %v", actual, tt.want)
			}
		})
	}
}
