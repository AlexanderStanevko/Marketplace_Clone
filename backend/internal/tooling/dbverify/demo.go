package dbverify

import (
	"context"
	"errors"
	"fmt"
	"os"
	"regexp"
	"strings"

	"github.com/jackc/pgx/v5"
)

const (
	demoURLEnv   = "NEON_DEMO_DATABASE_URL"
	demoDatabase = "marketplace"
	demoOwner    = "marketplace_owner"
	demoVersion  = 17
	fixtureGuard = "\\set ON_ERROR_STOP on\nSELECT foundation_seed.assert_seed();\n" +
		"SAVEPOINT require_fixture_transaction;\nRELEASE SAVEPOINT require_fixture_transaction;\n" +
		"SET LOCAL search_path = pg_catalog, public;\n"
)

var (
	directNeonHost  = regexp.MustCompile(`^ep-[a-z0-9]+(?:-[a-z0-9]+)*\.(?:[a-z0-9]+(?:-[a-z0-9]+)*\.)+neon\.tech$`)
	errDemoTarget   = errors.New("demo seed requires the confirmed direct production Neon endpoint, verified TLS, and the marketplace owner")
	errDemoIdentity = errors.New("demo seed refused the database identity, owner or applied migration set")
)

func validateDemoTarget(t target, expected string) error {
	cfg := t.config
	label, _, _ := strings.Cut(expected, ".")
	if !directNeonHost.MatchString(expected) || strings.HasSuffix(label, "-pooler") ||
		cfg.Host != expected || cfg.Database != demoDatabase || cfg.User != demoOwner ||
		cfg.Port != 5432 || cfg.TLSConfig == nil || cfg.TLSConfig.InsecureSkipVerify ||
		cfg.TLSConfig.ServerName != expected {
		return errDemoTarget
	}
	return nil
}

func (w workflow) seedNeonDemo(parent context.Context, endpoint string) error {
	t, err := externalTarget(demoURLEnv, os.Getenv, false)
	if err != nil {
		return err
	}
	if err := validateDemoTarget(t, endpoint); err != nil {
		return err
	}
	ctx, cancel := context.WithTimeout(parent, processTimeout)
	defer cancel()
	conn, err := t.connect(ctx)
	if err != nil {
		return err
	}
	defer closeConnection(conn)
	var bodyErr error
	err = pgx.BeginFunc(ctx, conn, func(tx pgx.Tx) error {
		bodyErr = w.runDemoSeed(ctx, tx, demoDatabase, demoOwner)
		return bodyErr
	})
	if bodyErr != nil {
		return bodyErr
	}
	if err != nil {
		return errors.New("demo seed transaction could not complete")
	}
	fmt.Fprintln(w.out, "Neon demo fixtures and integrity audit passed")
	return nil
}

func (w workflow) runDemoSeed(ctx context.Context, tx pgx.Tx, name, owner string) error {
	identity, err := w.sql("safety", "demo_identity.sql")
	if err != nil {
		return err
	}
	if _, err := tx.Exec(ctx, "SET LOCAL search_path = pg_catalog, public"); err != nil {
		return errDemoIdentity
	}
	if _, err := tx.Exec(ctx, "SELECT pg_advisory_xact_lock(hashtext('marketplace.neon_demo_seed'))"); err != nil {
		return errors.New("demo seed could not acquire its transaction lock")
	}
	var approved bool
	if err := tx.QueryRow(ctx, identity, name, owner, postgresMajor, demoVersion).Scan(&approved); err != nil || !approved {
		return errDemoIdentity
	}
	if _, err := tx.Exec(ctx, `SELECT set_config('marketplace.seed_clock', transaction_timestamp()::text, true),
		set_config('marketplace.demo_seed_opt_in', 'yes', true)`); err != nil {
		return errors.New("demo seed could not initialize transaction settings")
	}
	for _, name := range []string{"catalog.sql", "commerce.sql", "homepage.sql", "demo_stock.sql"} {
		source, err := w.sql("seeds", name)
		if err != nil {
			return err
		}
		if name != "demo_stock.sql" {
			// Substitute the remote identity check for the unchanged local-only prologue.
			body, found := strings.CutPrefix(source, fixtureGuard)
			if !found {
				return errors.New("demo seed could not recognize the guarded fixture")
			}
			source = body
		}
		if _, err := tx.Exec(ctx, source); err != nil {
			return fmt.Errorf("demo seed failed in %s", name)
		}
	}
	audit, err := w.sql("audit.sql")
	if err != nil {
		return err
	}
	if _, err := tx.Exec(ctx, audit); err != nil {
		return errors.New("demo integrity audit failed; seed rolled back")
	}
	return nil
}
