package httpserver

import (
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"testing/fstest"
)

func TestFrontendServesBrowserRoutesAndKeepsAPIFailuresJSON(t *testing.T) {
	const document = "<!doctype html><title>Marketplace</title>"
	build := fstest.MapFS{
		"index.html":        {Data: []byte(document)},
		"assets/app-abc.js": {Data: []byte("export {};")},
		"images/cover.png":  {Data: []byte("PNG fixture")},
		".env":              {Data: []byte("private fixture")},
	}
	frontend, err := NewFrontend(build)
	if err != nil {
		t.Fatal(err)
	}
	router := NewRouterWithFrontend(slog.New(slog.NewTextHandler(io.Discard, nil)), frontend, func(mux *http.ServeMux) {
		mux.HandleFunc("GET /api/v1/known", func(w http.ResponseWriter, _ *http.Request) {
			WriteJSON(w, http.StatusOK, map[string]bool{"ok": true})
		})
	})
	cases := []struct {
		name, method, path, accept, mime, body, cache string
		status                                        int
	}{
		{"landing", "GET", "/", "*/*", "text/html", document, "no-cache", 200},
		{"deep link", "GET", "/products/example", "text/html", "text/html", document, "no-cache", 200},
		{"protected UI deep link", "GET", "/orders", "text/html", "text/html", document, "no-cache", 200},
		{"bundle", "GET", "/assets/app-abc.js", "*/*", "", "export {};", "public, max-age=31536000, immutable", 200},
		{"cover", "GET", "/images/cover.png", "*/*", "image/png", "PNG fixture", "", 200},
		{"unknown endpoint", "GET", "/api/v1/missing", "text/html", "application/json", "NOT_FOUND", "no-store", 404},
		{"API precedence", "GET", "/api/v1/known", "text/html", "application/json", "ok", "no-store", 200},
		{"retired probe", "GET", "/healthz", "text/html", "application/json", "NOT_FOUND", "no-store", 404},
		{"missing asset", "GET", "/assets/missing.js", "text/html", "application/json", "NOT_FOUND", "no-store", 404},
		{"hidden file", "GET", "/.env", "text/html", "application/json", "NOT_FOUND", "no-store", 404},
		{"no directory listing", "GET", "/assets/", "text/html", "application/json", "NOT_FOUND", "no-store", 404},
		{"head", "HEAD", "/", "text/html", "text/html", "", "no-cache", 200},
		{"write method", "POST", "/", "text/html", "application/json", "NOT_FOUND", "no-store", 404},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			request := httptest.NewRequest(c.method, c.path, nil)
			request.Header.Set("Accept", c.accept)
			response := httptest.NewRecorder()
			router.ServeHTTP(response, request)
			if response.Code != c.status || !strings.HasPrefix(response.Header().Get("Content-Type"), c.mime) ||
				!strings.Contains(response.Body.String(), c.body) || response.Header().Get("Cache-Control") != c.cache ||
				(c.method == http.MethodHead && response.Body.Len() != 0) {
				t.Fatalf("unexpected response: %d %v %q", response.Code, response.Header(), response.Body.String())
			}
			policy := response.Header().Get("Content-Security-Policy")
			frame := response.Header().Get("X-Frame-Options")
			if c.mime == "text/html" {
				if policy != frontendContentPolicy || frame != "DENY" ||
					response.Header().Get(contentTypeOptionsHeader) != noSniff {
					t.Fatal("HTML must retain nosniff and enforce the frontend resource and framing policies")
				}
			} else if policy != "" || frame != "" {
				t.Fatal("document policies should not be sent on API or asset responses")
			}
		})
	}
}

func TestFrontendRequiresABuiltIndex(t *testing.T) {
	if _, err := NewFrontend(fstest.MapFS{}); err == nil {
		t.Fatal("expected a missing index startup error")
	}
}
