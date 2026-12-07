package dbverify

import (
	"bytes"
	"errors"
	"flag"
	"io"
	"strings"
	"testing"

	"github.com/jackc/pgx/v5"
)

func TestWorkflowFlagsAreModeSpecific(t *testing.T) {
	for _, args := range [][]string{{}, {"verify"}, {"verify", "--race"}, {"verify", "--confirm-development"},
		{"seed-development"}, {"enroll-development", "--confirm-development"}, {"migrate-up", "--confirm-disposable"},
		{"schema-check", "--unknown=fake-secret"}, {"verify", "--confirm-disposable", "extra"}} {
		if _, err := parse(args, io.Discard); err == nil || strings.Contains(err.Error(), "fake-secret") {
			t.Fatal("invalid arguments accepted or disclosed")
		}
	}
	var help bytes.Buffer
	if _, err := parse([]string{"verify", "--help"}, &help); !errors.Is(err, flag.ErrHelp) || !strings.Contains(help.String(), "confirm-disposable") {
		t.Fatal("missing workflow help")
	}
	opts, err := parse([]string{"verify", "--confirm-disposable", "--race", "--root", "backend"}, io.Discard)
	if err != nil || !opts.race || opts.root != "backend" {
		t.Fatal("valid verification flags rejected")
	}
}

func TestTargetParsingAndScratchEncoding(t *testing.T) {
	const local = "postgresql://marketplace_dev_owner:fake%3Avalue@127.0.0.1:5432/marketplace_dev_test"
	for _, raw := range []string{"", local, local + "?sslmode=disable&host=different", local + "?sslmode=disable&options=-c",
		local + "?sslmode=disable&sslmode=verify-full", local + "?sslmode=disable&port=1",
		strings.Replace(local, "127.0.0.1", "other.example", 1) + "?sslmode=disable",
		strings.Replace(local, "127.0.0.1", "127.0.0.1,other.example", 1) + "?sslmode=disable"} {
		if _, err := parseTarget(raw); err == nil || strings.Contains(err.Error(), "fake") {
			t.Fatal("invalid target accepted or disclosed")
		}
	}
	got, err := parseTarget(local + "?sslmode=disable")
	if err != nil || got.config.Password != "fake:value" || got.config.TLSConfig != nil {
		t.Fatal("valid local URI did not round-trip")
	}
	got, err = parseTarget(strings.Replace(local, "127.0.0.1", "other.example", 1) + "?sslmode=verify-full")
	if err != nil || got.config.TLSConfig == nil || got.config.TLSConfig.InsecureSkipVerify {
		t.Fatal("remote TLS policy changed")
	}

	guard := "-c marketplace.verify_opt_in=yes -c marketplace.verify_database=scratch"
	scoped, err := pgx.ParseConfig(scratchURL("scratch", "fake:@+", "5432", "scratch", guard))
	if err != nil || scoped.Password != "fake:@+" || scoped.RuntimeParams["options"] != guard {
		t.Fatal("libpq-style percent decoding did not preserve the guard and password")
	}
}

func TestDevelopmentTargetRejectsEnvironmentOverrides(t *testing.T) {
	const local = "postgresql://marketplace_dev_owner:fake@127.0.0.1:5432/marketplace_dev_test?sslmode=disable"
	values := map[string]string{developmentURLEnv: local, "PGHOSTADDR": "192.0.2.1"}
	if _, err := externalTarget(developmentURLEnv, func(k string) string { return values[k] }, true); err == nil {
		t.Fatal("inherited target override accepted")
	}
	delete(values, "PGHOSTADDR")
	values[developmentURLEnv] = strings.Replace(local, "marketplace_dev_owner", "other_owner", 1)
	if _, err := externalTarget(developmentURLEnv, func(k string) string { return values[k] }, true); err == nil {
		t.Fatal("incorrect owner accepted")
	}
}
