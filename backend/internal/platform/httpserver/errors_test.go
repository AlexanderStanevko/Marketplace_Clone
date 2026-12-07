package httpserver

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"testing"
)

func TestErrorRegistryMatchesSharedContract(t *testing.T) {
	data, err := os.ReadFile("../../../../contracts/error-codes.json")
	if err != nil {
		t.Fatal(err)
	}
	var contract map[errorCode]int
	if err := json.Unmarshal(data, &contract); err != nil {
		t.Fatal(err)
	}

	if len(errorCatalog) != len(contract) {
		t.Errorf("registry contains %d codes, contract contains %d", len(errorCatalog), len(contract))
	}
	for code, status := range contract {
		definition := errorCatalog[code]
		if definition.status != status || definition.message == "" {
			t.Errorf("%s = %+v, want status %d and a safe message", code, definition, status)
		}
	}
}

func TestWriteJSONConvertsEncodingFailureToPublicError(t *testing.T) {
	recorder := httptest.NewRecorder()
	recorder.Header().Set(requestIDHeader, "test-request")

	WriteJSON(recorder, http.StatusOK, make(chan string))

	var response errorResponse
	if err := json.Unmarshal(recorder.Body.Bytes(), &response); err != nil {
		t.Fatal(err)
	}
	if recorder.Code != http.StatusInternalServerError || response.Error.Code != InternalError {
		t.Errorf("response = %d %+v", recorder.Code, response.Error)
	}
	if response.Error.RequestID != "test-request" || response.Error.Message != errorCatalog[InternalError].message {
		t.Errorf("unexpected public error: %+v", response.Error)
	}
}
