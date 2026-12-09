package config

import (
	"encoding/base64"
	"strings"
	"testing"
)

func TestAuthConfigFailsClosed(t *testing.T) {
	key := base64.RawURLEncoding.EncodeToString([]byte(strings.Repeat("x", 32)))
	for _, tc := range []struct {
		mode, origin, secret string
		secure, valid        bool
	}{
		{"production", "https://buyer.example.invalid", key, true, true},
		{"production", "https://buyer.example.invalid:8443", key, true, true},
		{"development", "http://127.0.0.1:5173", key, false, true},
		{"development", "http://[::1]:5173", key, false, true},
		{"production", "http://127.0.0.1:5173", key, false, false},
		{"production", "https://buyer.example.invalid", "", false, false},
		{"production", "https://buyer.example.invalid/path", key, false, false},
		{"production", "https://BUYER.example.invalid", key, false, false},
		{"production", "https://buyer.example.invalid:", key, false, false},
		{"production", "https://buyer.example.invalid:443", key, false, false},
		{"production", "https://buyer.example.invalid:08443", key, false, false},
		{"production", "https://buyer.example.invalid:65536", key, false, false},
		{"development", "http://localhost:80", key, false, false},
		{"development", "http://buyer.example.invalid", key, false, false},
	} {
		lookup := map[string]string{authModeEnv: tc.mode, authOriginEnv: tc.origin, authSecretEnv: tc.secret}
		got, err := loadAuth(func(name string) (string, bool) { value, ok := lookup[name]; return value, ok })
		if (err == nil) != tc.valid || tc.valid && (!got.Enabled || got.Secure != tc.secure) {
			t.Errorf("wrong security policy for %s / %s", tc.mode, tc.origin)
		}
	}
}
