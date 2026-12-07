//go:build integration

package database_test

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/database"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/database/dbgen"
	"github.com/jackc/pgx/v5/pgxpool"
)

func TestTransactionLifecycleWithIndependentObserver(t *testing.T) {
	pool := testDatabaseWithLimit(t, 3*time.Second, 2)
	observer, err := pool.Acquire(t.Context())
	if err != nil {
		t.Fatal(err)
	}
	defer observer.Release()
	if err := authorizeConnection(t.Context(), observer); err != nil {
		t.Fatal(err)
	}
	rejected := errors.New("reject transaction")
	panicMarker := errors.New("transaction callback panic")
	for _, tt := range []struct {
		name     string
		expected error
	}{
		{"commit", nil}, {"callback-error", rejected}, {"cancel", context.Canceled},
		{"deadline", context.DeadlineExceeded}, {"panic", panicMarker},
	} {
		t.Run(tt.name, func(t *testing.T) {
			code := "verify-transaction-" + tt.name
			defer func() {
				cleanup, cancel := context.WithTimeout(context.Background(), time.Second)
				defer cancel()
				if _, err := observer.Exec(cleanup, "DELETE FROM genres WHERE code = $1", code); err != nil {
					t.Error("could not clean up transient genre")
				}
			}()
			ctx, cancel := context.WithCancel(t.Context())
			defer cancel()
			timeout := 2 * time.Second
			if tt.name == "deadline" {
				timeout = 350 * time.Millisecond
			}
			var writerPID int32
			work := func(run context.Context, tx dbgen.DBTX) error {
				if err := authorizeConnection(run, tx); err != nil {
					return err
				}
				if _, err := dbgen.New(tx).GetPublishedProductBySlug(run, "neon-harbor-steam-global"); err != nil {
					return err
				}
				if err := tx.QueryRow(run, "SELECT pg_backend_pid()").Scan(&writerPID); err != nil {
					return err
				}
				if writerPID == int32(observer.Conn().PgConn().PID()) {
					return errors.New("writer and observer unexpectedly share a connection")
				}
				if _, err := tx.Exec(run, "INSERT INTO genres (code, name) VALUES ($1, 'Transaction probe')", code); err != nil {
					return err
				}
				if visible, err := genreVisible(t.Context(), observer, code); err != nil || visible {
					return errors.New("independent connection saw uncommitted work or failed to read")
				}
				switch tt.name {
				case "cancel":
					cancel()
					return run.Err()
				case "deadline":
					<-run.Done()
					return run.Err()
				case "panic":
					panic(panicMarker)
				default:
					return tt.expected
				}
			}

			var recovered any
			func() {
				defer func() { recovered = recover() }()
				err = database.InTransaction(ctx, pool, timeout, work)
			}()

			if tt.name == "panic" {
				if recovered != panicMarker {
					t.Fatal("transaction did not propagate the original panic")
				}
			} else if recovered != nil || !errors.Is(err, tt.expected) {
				t.Fatalf("unexpected transaction result: %v", err)
			}
			if visible, err := genreVisible(t.Context(), observer, code); err != nil || visible != (tt.name == "commit") {
				t.Fatalf("observer visibility after %s = %t, error type = %T", tt.name, visible, err)
			}
			var open bool
			if err := observer.QueryRow(t.Context(), `
				SELECT EXISTS (SELECT FROM pg_stat_activity WHERE pid = $1 AND xact_start IS NOT NULL)
			`, writerPID).Scan(&open); err != nil || open || pool.Stat().AcquiredConns() != 1 {
				t.Fatal("transaction or writer connection was left open")
			}
		})
	}
}

func genreVisible(ctx context.Context, conn *pgxpool.Conn, code string) (bool, error) {
	var visible bool
	err := conn.QueryRow(ctx, "SELECT EXISTS (SELECT FROM genres WHERE code = $1)", code).Scan(&visible)
	return visible, err
}

func TestTransactionAcquisitionDeadlineAndClosedPool(t *testing.T) {
	pool := testDatabase(t, 150*time.Millisecond)
	_, err := pool.Exec(t.Context(), "SELECT pg_sleep(1)")
	assertPostgresError(t, err, "57014", "")
	held, err := pool.Acquire(t.Context())
	if err != nil {
		t.Fatal(err)
	}
	called := false
	err = database.InTransaction(t.Context(), pool, 100*time.Millisecond, func(context.Context, dbgen.DBTX) error {
		called = true
		return nil
	})
	held.Release()
	if called || !errors.Is(err, context.DeadlineExceeded) || pool.Stat().AcquiredConns() != 0 {
		t.Fatal("transaction acquired a saturated pool, missed its deadline, or leaked a connection")
	}
	if err := pool.Ping(t.Context()); err != nil {
		t.Fatal("pool was unusable after the deadline")
	}
	pool.Close()
	if conn, err := pool.Acquire(t.Context()); err == nil {
		conn.Release()
		t.Fatal("closed pool accepted another acquisition")
	}
}
