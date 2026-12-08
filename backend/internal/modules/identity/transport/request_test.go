package transport

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestCredentialJSONRejectsAmbiguousAndMalformedBodies(t *testing.T) {
	cases := []struct {
		body  string
		valid bool
	}{
		{`{"email":"buyer@example.invalid","password":"  valid \uD83D\uDE80 password  "}`, true},
		{`{"email":"buyer@example.invalid","password":"unterminated}`, false},
		{`{"email":"a","email":"b","password":"x"}`, false},
		{`{"email":"a","\u0065mail":"b","password":"x"}`, false},
		{`{"Email":"a","password":"x"}`, false},
		{`{"email":"a","password":null}`, false},
		{`{"email":"a","password":{"value":"x"}}`, false},
		{`{"email":"a","password":"x","status":"ACTIVE"}`, false},
		{`{"email":"a","password":"x"} {}`, false},
		{`{"email":"a","password":"\uD800"}`, false},
		{`{"email":"a","password":"` + strings.Repeat("x", maxAuthBody) + `"}`, false},
	}
	for _, tt := range cases {
		req := httptest.NewRequest(http.MethodPost, authPath+"login", strings.NewReader(tt.body))
		req.Header.Set("Content-Type", "application/json")

		values, ok := readCredentials(httptest.NewRecorder(), req, false)

		if ok != tt.valid {
			t.Error("wrong JSON validation result")
		}
		if ok && values["password"] != "  valid 🚀 password  " {
			t.Error("password contents changed")
		}
	}
}
