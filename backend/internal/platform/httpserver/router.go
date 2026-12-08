package httpserver

import (
	"crypto/rand"
	"log/slog"
	"net/http"
	"time"
)

const (
	fallbackRoute    = "/"
	requestLogEvent  = "http request"
	logRequestID     = "request_id"
	logRoute         = "route"
	logStatus        = "status"
	logDurationMS    = "duration_ms"
	logCSRFRejection = "csrf_rejection"
)

func NewRouter(logger *slog.Logger, register ...func(*http.ServeMux)) http.Handler {
	return NewRouterWithFrontend(logger, nil, register...)
}

func NewRouterWithFrontend(logger *slog.Logger, frontend http.Handler, register ...func(*http.ServeMux)) http.Handler {
	mux := http.NewServeMux()
	if frontend == nil {
		frontend = http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
			WriteError(w, NotFound)
		})
	}
	mux.Handle(fallbackRoute, frontend)
	for _, routes := range register {
		routes(mux)
	}
	return logRequests(logger, mux)
}

type responseLog struct {
	http.ResponseWriter
	status        int
	csrfRejection CSRFRejection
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
		attributes := []slog.Attr{
			slog.String(logRequestID, requestID),
			slog.String(logRoute, r.Pattern),
			slog.Int(logStatus, status),
			slog.Int64(logDurationMS, time.Since(start).Milliseconds()),
		}
		if response.csrfRejection != "" {
			attributes = append(attributes, slog.String(logCSRFRejection, string(response.csrfRejection)))
		}
		logger.LogAttrs(r.Context(), slog.LevelInfo, requestLogEvent, attributes...)
	})
}
