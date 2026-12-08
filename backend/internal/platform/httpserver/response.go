package httpserver

import (
	"encoding/json"
	"net/http"
)

const (
	jsonContentType          = "application/json; charset=utf-8"
	requestIDHeader          = "X-Request-ID"
	contentTypeHeader        = "Content-Type"
	cacheControlHeader       = "Cache-Control"
	contentTypeOptionsHeader = "X-Content-Type-Options"
	cacheNoStore             = "no-store"
	noSniff                  = "nosniff"
)

func WriteJSON(w http.ResponseWriter, status int, body any) {
	data, err := json.Marshal(body)
	if err != nil {
		status = errorCatalog[InternalError].status
		data, _ = json.Marshal(errorFor(w, InternalError))
	}

	w.Header().Set(contentTypeHeader, jsonContentType)
	w.Header().Set(cacheControlHeader, cacheNoStore)
	w.Header().Set(contentTypeOptionsHeader, noSniff)
	w.WriteHeader(status)
	_, _ = w.Write(data)
}

func WriteNoContent(w http.ResponseWriter) {
	w.Header().Set(cacheControlHeader, cacheNoStore)
	w.WriteHeader(http.StatusNoContent)
}
