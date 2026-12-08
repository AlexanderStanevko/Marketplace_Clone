package httpserver

import (
	"encoding/json"
	"io"
	"mime"
	"net/http"
	"slices"
	"unicode/utf8"
)

const IdempotencyHeader = "Idempotency-Key"

func ReadJSON(w http.ResponseWriter, r *http.Request, max int64) ([]byte, bool) {
	types := r.Header.Values("Content-Type")
	if len(types) != 1 {
		return nil, false
	}
	media, params, err := mime.ParseMediaType(types[0])
	if err != nil || media != "application/json" || (len(params) != 0 && (len(params) != 1 || params["charset"] != "utf-8")) {
		return nil, false
	}
	raw, err := io.ReadAll(http.MaxBytesReader(w, r.Body, max))
	return raw, err == nil && utf8.Valid(raw)
}

// ExactObject rejects repeated, unexpected, missing and null fields.
func ExactObject(decoder *json.Decoder, fields ...string) (map[string]json.RawMessage, bool) {
	if token, err := decoder.Token(); token != json.Delim('{') || err != nil {
		return nil, false
	}
	values := make(map[string]json.RawMessage, len(fields))
	for decoder.More() {
		token, err := decoder.Token()
		field, ok := token.(string)
		if err != nil || !ok || !slices.Contains(fields, field) || values[field] != nil {
			return nil, false
		}
		var value json.RawMessage
		if decoder.Decode(&value) != nil || string(value) == "null" {
			return nil, false
		}
		values[field] = value
	}
	if token, err := decoder.Token(); token != json.Delim('}') || err != nil || len(values) != len(fields) {
		return nil, false
	}
	_, err := decoder.Token()
	return values, err == io.EOF
}
