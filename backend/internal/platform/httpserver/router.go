package httpserver

import (
	"crypto/rand"
	"log/slog"
	"net/http"
	"time"
)

func NewRouter(logger *slog.Logger, health http.Handler) http.Handler {
	mux := http.NewServeMux()
	for _, path := range []string{HealthPath, LivenessPath} {
		mux.Handle("GET "+path, health)
		mux.HandleFunc(path, func(w http.ResponseWriter, _ *http.Request) {
			w.Header().Set("Allow", "GET, HEAD")
			writeError(w, methodNotAllowed)
		})
	}
	mux.HandleFunc("/", func(w http.ResponseWriter, _ *http.Request) {
		writeError(w, notFound)
	})
	return logRequests(logger, mux)
}

type responseLog struct {
	http.ResponseWriter
	status int
}

func (w *responseLog) WriteHeader(status int) {
	if w.status == 0 {
		w.status = status
		w.ResponseWriter.WriteHeader(status)
	}
}

func (w *responseLog) Write(data []byte) (int, error) {
	if w.status == 0 {
		w.WriteHeader(http.StatusOK)
	}
	return w.ResponseWriter.Write(data)
}

func (w *responseLog) Unwrap() http.ResponseWriter {
	return w.ResponseWriter
}

func logRequests(logger *slog.Logger, next *http.ServeMux) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		requestID := rand.Text()
		w.Header().Set(requestIDHeader, requestID)
		response := &responseLog{ResponseWriter: w}
		next.ServeHTTP(response, r)
		status := response.status
		if status == 0 {
			status = http.StatusOK
		}
		logger.InfoContext(r.Context(), "http request",
			"request_id", requestID,
			"route", r.Pattern,
			"status", status,
			"duration_ms", time.Since(start).Milliseconds(),
		)
	})
}
