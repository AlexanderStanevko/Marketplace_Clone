package httpserver

import "net/http"

type errorCode string

const (
	NotFound               errorCode = "NOT_FOUND"
	InternalError          errorCode = "INTERNAL_ERROR"
	InvalidQuery           errorCode = "INVALID_QUERY"
	ServiceUnavailable     errorCode = "SERVICE_UNAVAILABLE"
	ValidationError        errorCode = "VALIDATION_ERROR"
	InvalidCredentials     errorCode = "INVALID_CREDENTIALS"
	AuthenticationRequired errorCode = "AUTHENTICATION_REQUIRED"
	CSRFValidationFailed   errorCode = "CSRF_VALIDATION_FAILED"
	RegistrationFailed     errorCode = "REGISTRATION_FAILED"
	RateLimitExceeded      errorCode = "RATE_LIMIT_EXCEEDED"
)

type errorDefinition struct {
	status  int
	message string
}

var errorCatalog = map[errorCode]errorDefinition{
	NotFound:               {http.StatusNotFound, "Resource not found."},
	InternalError:          {http.StatusInternalServerError, "An unexpected error occurred."},
	InvalidQuery:           {http.StatusBadRequest, "The query parameters are invalid."},
	ServiceUnavailable:     {http.StatusServiceUnavailable, "Marketplace data is temporarily unavailable."},
	ValidationError:        {http.StatusBadRequest, "The request is invalid."},
	InvalidCredentials:     {http.StatusUnauthorized, "The email or password is incorrect."},
	AuthenticationRequired: {http.StatusUnauthorized, "Sign in to continue."},
	CSRFValidationFailed:   {http.StatusForbidden, "The request could not be verified."},
	RegistrationFailed:     {http.StatusConflict, "The account could not be registered."},
	RateLimitExceeded:      {http.StatusTooManyRequests, "Too many attempts. Try again later."},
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
