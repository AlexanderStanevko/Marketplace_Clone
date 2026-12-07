package database

import (
	"errors"
	"strings"
	"testing"
	"time"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/config"
)

func TestDirectPoolSettingsValidationAndPolicy(t *testing.T) {
	const testURL = "postgresql://owner:synthetic-secret@127.0.0.1:5432/demo?sslmode=disable"
	defaults := config.Database{URL: testURL, ConnectTimeout: 5 * time.Second, QueryTimeout: 3 * time.Second, MaxConns: 8}
	overrides := config.Database{URL: testURL, ConnectTimeout: 100 * time.Millisecond, QueryTimeout: 60 * time.Second, MaxConns: 64}
	for _, test := range []struct {
		settings config.Database
		timeout  string
	}{{defaults, "3000"}, {overrides, "60000"}} {
		got, err := poolConfig(test.settings)
		if err != nil {
			t.Fatal(err)
		}
		if got.MaxConns != test.settings.MaxConns || got.MinConns != 0 || got.MinIdleConns != 0 ||
			got.MaxConnLifetime != 30*time.Minute || got.MaxConnIdleTime != 5*time.Minute ||
			got.ConnConfig.ConnectTimeout != test.settings.ConnectTimeout {
			t.Fatal("pool lifecycle policy changed")
		}
		for _, name := range []string{statementTimeoutParam, lockTimeoutParam, idleTransactionTimeoutParam} {
			if got.ConnConfig.RuntimeParams[name] != test.timeout {
				t.Errorf("%s timeout policy changed", name)
			}
		}
	}
	for _, mutate := range []func(*config.Database){
		func(d *config.Database) { d.URL = "" },
		func(d *config.Database) { d.URL = "https://synthetic-secret" },
		func(d *config.Database) { d.ConnectTimeout = 99 * time.Millisecond },
		func(d *config.Database) { d.QueryTimeout = 61 * time.Second },
		func(d *config.Database) { d.MaxConns = 0 },
		func(d *config.Database) { d.MaxConns = 65 },
	} {
		invalid := defaults
		mutate(&invalid)
		pool, err := Open(t.Context(), invalid)
		if pool != nil || !errors.Is(err, ErrInvalidConfiguration) || strings.Contains(err.Error(), "synthetic-secret") {
			t.Fatal("direct pool configuration was accepted or disclosed")
		}
	}
}
