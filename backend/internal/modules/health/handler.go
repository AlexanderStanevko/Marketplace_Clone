package health

import (
	"net/http"

	"github.com/AlexanderStanevko/Web_Shop/backend/internal/platform/httpserver"
)

type status string

const statusOK status = "ok"

type response struct {
	Status status `json:"status"`
}

func Handler(w http.ResponseWriter, _ *http.Request) {
	httpserver.WriteJSON(w, http.StatusOK, response{Status: statusOK})
}
