package httpserver

import "net/http"

type errorCode string
type CSRFRejection string

const (
	CSRFOriginMissing  CSRFRejection = "origin_missing"
	CSRFOriginMultiple CSRFRejection = "origin_multiple"
	CSRFOriginMismatch CSRFRejection = "origin_mismatch"
	CSRFTokenMissing   CSRFRejection = "token_missing"
	CSRFTokenMultiple  CSRFRejection = "token_multiple"
	CSRFTokenInvalid   CSRFRejection = "token_invalid"
)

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
	IdempotencyConflict    errorCode = "IDEMPOTENCY_CONFLICT"
	IdempotencyExpired     errorCode = "IDEMPOTENCY_EXPIRED"
	CartLimitExceeded      errorCode = "CART_LIMIT_EXCEEDED"
	CartOfferUnavailable   errorCode = "CART_OFFER_UNAVAILABLE"
	CartEmpty              errorCode = "CART_EMPTY"
	CartChanged            errorCode = "CART_CHANGED"
	PriceChanged           errorCode = "PRICE_CHANGED"
	InsufficientStock      errorCode = "INSUFFICIENT_STOCK"
	OfferUnavailable       errorCode = "OFFER_UNAVAILABLE"
	CheckoutQuoteExpired   errorCode = "CHECKOUT_QUOTE_EXPIRED"
	InvalidCheckoutQuote   errorCode = "INVALID_CHECKOUT_QUOTE"
	PaymentDeclined        errorCode = "PAYMENT_DECLINED"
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
	IdempotencyConflict:    {http.StatusConflict, "The retry key was already used for a different request."},
	IdempotencyExpired:     {http.StatusConflict, "The retry window has expired. Review the current cart."},
	CartLimitExceeded:      {http.StatusConflict, "The requested quantity exceeds the cart limit."},
	CartOfferUnavailable:   {http.StatusConflict, "The requested offer or quantity is unavailable."},
	CartEmpty:              {http.StatusConflict, "The cart is empty."},
	CartChanged:            {http.StatusConflict, "The cart has changed."},
	PriceChanged:           {http.StatusConflict, "An offer price has changed."},
	InsufficientStock:      {http.StatusConflict, "The selected offers have insufficient stock."},
	OfferUnavailable:       {http.StatusConflict, "A selected offer is unavailable."},
	CheckoutQuoteExpired:   {http.StatusConflict, "The checkout quote expired."},
	InvalidCheckoutQuote:   {http.StatusBadRequest, "The checkout quote is invalid."},
	PaymentDeclined:        {http.StatusUnprocessableEntity, "The simulated payment was declined."},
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

// WriteCSRFError keeps the rejection reason in the server's request log.
func WriteCSRFError(w http.ResponseWriter, reason CSRFRejection) {
	if response, ok := w.(*responseLog); ok {
		response.csrfRejection = reason
	}
	WriteError(w, CSRFValidationFailed)
}
