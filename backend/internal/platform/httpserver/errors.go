package httpserver

import "net/http"

type errorCode string

const (
	notFound         errorCode = "NOT_FOUND"
	methodNotAllowed errorCode = "METHOD_NOT_ALLOWED"
	internalError    errorCode = "INTERNAL_ERROR"
)

type errorDefinition struct {
	status  int
	message string
}

var errorCatalog = map[errorCode]errorDefinition{
	notFound:         {http.StatusNotFound, "Resource not found."},
	methodNotAllowed: {http.StatusMethodNotAllowed, "Method not allowed."},
	internalError:    {http.StatusInternalServerError, "An unexpected error occurred."},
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

func writeError(w http.ResponseWriter, code errorCode) {
	WriteJSON(w, errorCatalog[code].status, errorFor(w, code))
}
