package dbverify

import (
	"context"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"strings"

	"github.com/jackc/pgx/v5"
)

const developmentRefusal = "development database authorization refused"

func (w workflow) sql(parts ...string) (string, error) {
	path := filepath.Join(w.run.dir, "db", filepath.Join(parts...))
	data, err := os.ReadFile(path)
	if err != nil {
		return "", fmt.Errorf("required SQL source unavailable: %s", filepath.Join(parts...))
	}
	return strings.ReplaceAll(string(data), "\r\n", "\n"), nil
}

func (w workflow) develop(parent context.Context, target target, marker string, enroll bool, expected string) error {
	if !markerFormat.MatchString(marker) || (enroll && target.config.Database != expected) {
		return errors.New(developmentRefusal)
	}
	ctx, cancel := context.WithTimeout(parent, processTimeout)
	defer cancel()
	conn, err := target.connect(ctx)
	if err != nil {
		return err
	}
	defer closeConnection(conn)
	if enroll {
		if err := w.enroll(ctx, conn, expected, marker); err != nil {
			return err
		}
		fmt.Fprintln(w.out, "Local development enrollment passed")
		return nil
	}
	if err := w.seedDevelopment(ctx, conn, target.config.Database, marker); err != nil {
		return err
	}
	fmt.Fprintln(w.out, "Development seed and integrity audit passed")
	return nil
}

func closeConnection(conn *pgx.Conn) {
	ctx, cancel := context.WithTimeout(context.Background(), pipeTimeout)
	defer cancel()
	_ = conn.Close(ctx)
}

func (w workflow) enroll(ctx context.Context, conn *pgx.Conn, expected, marker string) error {
	identity, err := w.sql("safety", "development_identity.sql")
	if err != nil {
		return err
	}
	check := func(tx pgx.Tx) error {
		if _, err := tx.Exec(ctx, "SET LOCAL search_path = pg_catalog"); err != nil {
			return errors.New("development enrollment could not inspect the database")
		}
		var approved bool
		if err := tx.QueryRow(ctx, identity, expected).Scan(&approved); err != nil || !approved {
			return errors.New("enrollment requires an unmarked, empty database and its dedicated non-privileged owner")
		}
		return nil
	}
	if err := pgx.BeginTxFunc(ctx, conn, pgx.TxOptions{AccessMode: pgx.ReadOnly}, check); err != nil {
		return errors.New("enrollment requires an unmarked, empty database and its dedicated non-privileged owner")
	}
	definition, err := w.sql("safety", "assertion_development.sql")
	if err != nil {
		return err
	}
	err = pgx.BeginFunc(ctx, conn, func(tx pgx.Tx) error {
		if _, err := tx.Exec(ctx, "SELECT pg_advisory_xact_lock(hashtext('marketplace.development_enrollment'))"); err != nil {
			return err
		}
		if err := check(tx); err != nil {
			return err
		}
		// The identifier is quoted. The marker has already been validated as fixed-length hex.
		if _, err := tx.Exec(ctx, "COMMENT ON DATABASE "+pgx.Identifier{expected}.Sanitize()+" IS 'marketplace-development:"+marker+"'"); err != nil {
			return err
		}
		_, err := tx.Exec(ctx, definition)
		return err
	})
	if err != nil {
		return errors.New("development enrollment transaction failed")
	}
	return nil
}

func (w workflow) seedDevelopment(ctx context.Context, conn *pgx.Conn, database, marker string) error {
	var bodyErr error
	err := pgx.BeginFunc(ctx, conn, func(tx pgx.Tx) error {
		bodyErr = w.runSeed(ctx, tx, database, marker)
		return bodyErr
	})
	if err != nil && bodyErr == nil {
		return errors.New("development seed transaction could not complete")
	}
	return bodyErr
}

func (w workflow) runSeed(ctx context.Context, tx pgx.Tx, database, marker string) error {
	if _, err := tx.Exec(ctx, `SELECT set_config('marketplace.development_opt_in', 'yes', true),
   set_config('marketplace.development_database', $1, true), set_config('marketplace.development_marker', $2, true),
   set_config('search_path', 'pg_catalog, public', true)`, database, marker); err != nil {
		return errors.New(developmentRefusal)
	}
	if _, err := tx.Exec(ctx, "SELECT foundation_development.assert_development()"); err != nil {
		return errors.New(developmentRefusal)
	}
	for _, name := range []string{"clock.sql", "catalog.sql", "commerce.sql", "homepage.sql"} {
		sql, err := w.sql("seeds", name)
		if err != nil {
			return err
		}
		body, ok := strings.CutPrefix(sql, "\\set ON_ERROR_STOP on\n")
		if !ok {
			return errors.New("seed fragment missing its psql stop-on-error guard")
		}
		if _, err := tx.Exec(ctx, body); err != nil {
			return fmt.Errorf("development seed failed in %s", name)
		}
	}
	audit, err := w.sql("audit.sql")
	if err != nil {
		return err
	}
	if _, err := tx.Exec(ctx, audit); err != nil {
		return errors.New("development integrity audit failed; seed rolled back")
	}
	return nil
}
