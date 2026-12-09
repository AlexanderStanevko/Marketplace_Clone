package exchangerates

import (
	"net/http"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/httpserver"
)

const path = "/api/v1/exchange-rates"

func (c *Cache) Routes(mux *http.ServeMux) {
	mux.HandleFunc(http.MethodGet+" "+path, func(w http.ResponseWriter, r *http.Request) {
		if r.URL.RawQuery != "" {
			httpserver.WriteError(w, httpserver.InvalidQuery)
			return
		}
		httpserver.WriteJSON(w, http.StatusOK, c.snapshot())
	})
}
