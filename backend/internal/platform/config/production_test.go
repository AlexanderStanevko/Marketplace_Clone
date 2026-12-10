package config

import (
	"encoding/base64"
	"maps"
	"strings"
	"testing"
)

func TestProductionStartupRequiresCompleteSettings(t *testing.T) {
	testKey := func(char string) string {
		return base64.RawURLEncoding.EncodeToString([]byte(strings.Repeat(char, 32)))
	}
	valid := map[string]string{
		appModeEnv:        productionMode,
		databaseURLEnv:    "postgres://runtime:fixture-password@database.example.invalid/marketplace?sslmode=verify-full",
		authModeEnv:       authProduction,
		authOriginEnv:     "https://shop.example.invalid",
		authSecretEnv:     testKey("a"),
		checkoutSecretEnv: testKey("b"),
		webRootEnv:        "dist",
	}
	read := func(env map[string]string) (Settings, error) {
		return load(func(key string) (string, bool) { value, present := env[key]; return value, present })
	}

	got, err := read(valid)
	if err != nil {
		t.Fatal(err)
	}
	if !got.Database.Configured() || !got.Database.RequireVerifiedTLS || !got.Auth.Secure ||
		got.CheckoutSecret == ([32]byte{}) || got.WebRoot == "" {
		t.Fatal("expected verified TLS, secure cookies, a checkout key and a frontend build")
	}

	for _, test := range []struct{ name, field, value, issue string }{
		{"missing database", databaseURLEnv, "", databaseURLEnv},
		{"omitted TLS policy", databaseURLEnv, strings.Split(valid[databaseURLEnv], "?")[0], databaseURLEnv},
		{"unenforced TLS identity", databaseURLEnv, strings.ReplaceAll(valid[databaseURLEnv], "verify-full", "require"), databaseURLEnv},
		{"conflicting TLS policies", databaseURLEnv, valid[databaseURLEnv] + "&sslmode=disable", databaseURLEnv},
		{"development cookie policy", authModeEnv, authDevelopment, authOriginEnv},
		{"missing auth mode", authModeEnv, "", authModeEnv},
		{"insecure origin", authOriginEnv, "http://shop.example.invalid", authOriginEnv},
		{"missing CSRF secret", authSecretEnv, "", authSecretEnv},
		{"missing checkout secret", checkoutSecretEnv, "", checkoutSecretEnv},
		{"reused checkout secret", checkoutSecretEnv, valid[authSecretEnv], checkoutSecretEnv},
		{"missing frontend", webRootEnv, "", webRootEnv},
		{"unrecognized app mode", appModeEnv, "staging", appModeEnv},
	} {
		t.Run(test.name, func(t *testing.T) {
			env := maps.Clone(valid)
			if test.value == "" {
				delete(env, test.field)
			} else {
				env[test.field] = test.value
			}
			_, err := read(env)
			if err == nil || !strings.Contains(err.Error(), test.issue) || strings.Contains(err.Error(), "fixture-password") {
				t.Fatal("configuration must fail with a sanitized diagnostic naming the invalid setting")
			}
		})
	}
}

func TestExplicitDevelopmentModeKeepsLocalShellAvailable(t *testing.T) {
	settings, err := load(func(key string) (string, bool) {
		if key == appModeEnv {
			return developmentMode, true
		}
		return "", false
	})
	if err != nil || settings.Database.Configured() || settings.Auth.Enabled {
		t.Fatal("development shell should continue to start without marketplace dependencies")
	}
}
