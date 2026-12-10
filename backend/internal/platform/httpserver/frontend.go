package httpserver

import (
	"bytes"
	"errors"
	"io/fs"
	"net/http"
	"path"
	"strings"
	"time"
)

const (
	indexPage    = "index.html"
	apiRoot      = "/api"
	buildAssets  = "/assets"
	publicImages = "/images"
	retiredProbe = "/healthz"
)

// The built SPA loads its modules, styles, images and API from this origin.
const frontendContentPolicy = "default-src 'none'; script-src 'self'; style-src 'self'; " +
	"img-src 'self'; font-src 'self'; connect-src 'self'; base-uri 'none'; " +
	"object-src 'none'; form-action 'self'; frame-ancestors 'none'"

func NewFrontend(build fs.FS) (http.Handler, error) {
	index, err := fs.ReadFile(build, indexPage)
	if err != nil || len(index) == 0 {
		return nil, errors.New("frontend build requires a readable index.html")
	}
	files := http.FileServerFS(build)
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		urlPath := r.URL.Path
		if (r.Method != http.MethodGet && r.Method != http.MethodHead) ||
			isPathPrefix(urlPath, apiRoot) || urlPath == retiredProbe {
			WriteError(w, NotFound)
			return
		}
		w.Header().Set(contentTypeOptionsHeader, noSniff)
		name := strings.TrimPrefix(urlPath, "/")
		if name != "" && name != indexPage {
			if !fs.ValidPath(name) || strings.HasPrefix(name, ".") || strings.Contains(name, "/.") {
				WriteError(w, NotFound)
				return
			}
			if file, err := fs.Stat(build, name); err == nil && file.Mode().IsRegular() {
				if isPathPrefix(urlPath, buildAssets) {
					w.Header().Set(cacheControlHeader, "public, max-age=31536000, immutable")
				}
				files.ServeHTTP(w, r)
				return
			}
			if path.Ext(name) != "" || isPathPrefix(urlPath, buildAssets) ||
				isPathPrefix(urlPath, publicImages) || !strings.Contains(r.Header.Get("Accept"), "text/html") {
				WriteError(w, NotFound)
				return
			}
		}
		w.Header().Set(cacheControlHeader, "no-cache")
		w.Header().Set("X-Frame-Options", "DENY")
		w.Header().Set("Content-Security-Policy", frontendContentPolicy)
		http.ServeContent(w, r, indexPage, time.Time{}, bytes.NewReader(index))
	}), nil
}

func isPathPrefix(value, prefix string) bool {
	return value == prefix || strings.HasPrefix(value, prefix+"/")
}
