package database

import (
	"bytes"
	"errors"
	"log/slog"
	"strings"
	"testing"
	"time"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/config"
	"github.com/jackc/pgx/v5/pgconn"
)

func TestDirectPoolSettingsValidationAndPolicy(t *testing.T) {
	const testURL = "postgresql://owner:synthetic-secret@127.0.0.1:5432/demo?sslmode=verify-full" +
		"&application_name=fixture&statement_timeout=0&lock_timeout=0" +
		"&idle_in_transaction_session_timeout=0&pg_trgm.similarity_threshold=0"
	defaults := config.Database{URL: testURL, ConnectTimeout: 5 * time.Second, QueryTimeout: 3 * time.Second, MaxConns: 8}
	overrides := config.Database{URL: testURL, ConnectTimeout: 100 * time.Millisecond, QueryTimeout: 60 * time.Second, MaxConns: 64}
	for _, settings := range []config.Database{defaults, overrides} {
		got, err := poolConfig(settings)
		if err != nil {
			t.Fatal(err)
		}
		if got.MaxConns != settings.MaxConns || got.MinConns != 0 || got.MinIdleConns != 0 ||
			got.MaxConnLifetime != 30*time.Minute || got.MaxConnIdleTime != 5*time.Minute ||
			got.ConnConfig.ConnectTimeout != settings.ConnectTimeout {
			t.Fatal("pool lifecycle policy changed")
		}
		if got.AfterConnect == nil || got.ConnConfig.RuntimeParams["application_name"] != "fixture" {
			t.Fatal("session hook or unrelated startup parameter missing")
		}
		tls := got.ConnConfig.TLSConfig
		if tls == nil || tls.InsecureSkipVerify || tls.ServerName != "127.0.0.1" || len(got.ConnConfig.Fallbacks) != 0 {
			t.Fatal("verify-full direct TLS policy changed")
		}
		for _, name := range []string{statementTimeoutParam, lockTimeoutParam, idleTransactionTimeoutParam, trigramSimilarityParam} {
			if _, found := got.ConnConfig.RuntimeParams[name]; found {
				t.Errorf("%s is still sent as a startup parameter", name)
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

func TestStartupDiagnosticsLogOnlySafeFields(t *testing.T) {
	const secret = "sensitive-driver-detail"
	var output bytes.Buffer
	logger := slog.New(slog.NewJSONHandler(&output, nil))
	driver := &pgconn.PgError{Code: "28P01", Message: secret, Detail: secret}

	failure := newStartupError(ErrUnavailable, stageConnect, driver)
	logger.Error("server failed", "error", failure)

	want := `"error":{"category":"database_unavailable","stage":"connect","sqlstate":"28P01"}`
	if !strings.Contains(output.String(), want) || strings.Contains(output.String(), secret) ||
		strings.Contains(failure.Error(), secret) || !errors.Is(failure, ErrUnavailable) || errors.Is(failure, driver) {
		t.Fatal("unexpected startup error or diagnostic fields")
	}

	output.Reset()
	logger.Error("server failed", "error", newStartupError(ErrInvalidConfiguration, stageConfiguration, errors.New(secret)))
	want = `"error":{"category":"invalid_configuration","stage":"configuration"}`
	if !strings.Contains(output.String(), want) || strings.Contains(output.String(), secret) {
		t.Fatal("unexpected configuration error fields")
	}
}
