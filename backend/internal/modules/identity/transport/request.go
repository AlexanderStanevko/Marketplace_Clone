package transport

import (
	"bytes"
	"encoding/json"
	"io"
	"mime"
	"net/http"
	"strconv"
	"unicode/utf8"
)

const maxAuthBody = 8192

func readCredentials(w http.ResponseWriter, r *http.Request, register bool) (map[string]string, bool) {
	content := r.Header.Values("Content-Type")
	if len(content) != 1 {
		return nil, false
	}
	media, params, err := mime.ParseMediaType(content[0])
	if err != nil || media != "application/json" || (len(params) != 0 && (len(params) != 1 || params["charset"] != "utf-8")) {
		return nil, false
	}
	raw, err := io.ReadAll(http.MaxBytesReader(w, r.Body, maxAuthBody))
	if err != nil || !utf8.Valid(raw) || !validUnicodeEscapes(raw) {
		return nil, false
	}
	decoder := json.NewDecoder(bytes.NewReader(raw))
	opening, err := decoder.Token()
	if err != nil || opening != json.Delim('{') {
		return nil, false
	}
	values := make(map[string]string, 3)
	for decoder.More() {
		key, err := decoder.Token()
		if err != nil || (key != "email" && key != "password" && (!register || key != "displayName")) {
			return nil, false
		}
		name, ok := key.(string)
		if !ok {
			return nil, false
		}
		if _, exists := values[name]; exists {
			return nil, false
		}
		value, err := decoder.Token()
		text, ok := value.(string)
		if err != nil || !ok {
			return nil, false
		}
		values[name] = text
	}
	closing, err := decoder.Token()
	if err != nil || closing != json.Delim('}') || len(values) != 2+boolInt(register) {
		return nil, false
	}
	_, err = decoder.Token()
	return values, err == io.EOF
}

func boolInt(value bool) int {
	if value {
		return 1
	}
	return 0
}

// encoding/json replaces unpaired surrogate escapes. Reject those before decoding credentials.
func validUnicodeEscapes(raw []byte) bool {
	for i := 0; i < len(raw); i++ {
		if raw[i] != '\\' {
			continue
		}
		i++
		if i >= len(raw) || raw[i] != 'u' {
			continue
		}
		if i+4 >= len(raw) {
			return false
		}
		value, err := strconv.ParseUint(string(raw[i+1:i+5]), 16, 16)
		if err != nil || value >= 0xDC00 && value <= 0xDFFF {
			return false
		}
		i += 4
		if value < 0xD800 || value > 0xDBFF {
			continue
		}
		if i+6 >= len(raw) || raw[i+1] != '\\' || raw[i+2] != 'u' {
			return false
		}
		low, err := strconv.ParseUint(string(raw[i+3:i+7]), 16, 16)
		if err != nil || low < 0xDC00 || low > 0xDFFF {
			return false
		}
		i += 6
	}
	return true
}
