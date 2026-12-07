package httpserver

import "net/http"

type errorCode string

const (
	notFound           errorCode = "NOT_FOUND"
	internalError      errorCode = "INTERNAL_ERROR"
	InvalidQuery       errorCode = "INVALID_QUERY"
	ServiceUnavailable errorCode = "SERVICE_UNAVAILABLE"
)

type errorDefinition struct {
	status  int
	message string
}

var errorCatalog = map[errorCode]errorDefinition{
	notFound:           {http.StatusNotFound, "Resource not found."},
	internalError:      {http.StatusInternalServerError, "An unexpected error occurred."},
	InvalidQuery:       {http.StatusBadRequest, "The query parameters are invalid."},
	ServiceUnavailable: {http.StatusServiceUnavailable, "Marketplace data is temporarily unavailable."},
}

type errorResponse struct {
	Error publicError `json:"error"`
}

type publicError struct {
	Code      errorCode `json:"code"`
	Message   string    `json:"message"`
	Details   struct{}  `json:"details"`
	RequestID string    `json:"requestId"`
}

func errorFor(w http.ResponseWriter, code errorCode) errorResponse {
	return errorResponse{Error: publicError{
		Code:      code,
		Message:   errorCatalog[code].message,
		RequestID: w.Header().Get(requestIDHeader),
	}}
}

func WriteError(w http.ResponseWriter, code errorCode) {
	WriteJSON(w, errorCatalog[code].status, errorFor(w, code))
}
