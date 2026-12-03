package httpserver

const (
	apiV1Prefix  = "/api/v1"
	HealthPath   = apiV1Prefix + "/health"
	LivenessPath = "/healthz"
)
