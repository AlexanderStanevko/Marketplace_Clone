//go:build integration

package database_test

import (
	"bytes"
	"context"
	"errors"
	"log/slog"
	"strings"
	"testing"
	"time"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/database"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/tooling/dbverify"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

func TestSessionSettingsApplyToEveryConnectionAndReplacement(t *testing.T) {
	const (
		queryTimeout  = 3700 * time.Millisecond
		physicalConns = 3
	)
	pool := openIntegrationPool(t, dbverify.TestRuntimeURLEnv, queryTimeout, physicalConns)
	ctx, cancel := context.WithTimeout(t.Context(), 5*time.Second)
	defer cancel()
	pids := make(map[uint32]bool)

	for range physicalConns - 1 {
		conn := acquireSession(t, ctx, pool)
		defer conn.Release()
		checkInitializedSession(t, ctx, conn.Conn(), pids)
	}
	last := acquireSession(t, ctx, pool).Hijack()
	defer last.Close(ctx)
	checkInitializedSession(t, ctx, last, pids)

	if err := last.Close(ctx); err != nil {
		t.Fatal("could not close the retired connection")
	}
	replacement := acquireSession(t, ctx, pool)
	defer replacement.Release()
	checkInitializedSession(t, ctx, replacement.Conn(), pids)
}

func checkInitializedSession(t *testing.T, ctx context.Context, conn *pgx.Conn, pids map[uint32]bool) {
	t.Helper()
	pid := conn.PgConn().PID()
	if pids[pid] {
		t.Fatal("test expected a distinct PostgreSQL physical connection")
	}
	pids[pid] = true
	var statement, lock, idle time.Duration
	var threshold float64
	err := conn.QueryRow(ctx, `
		SELECT current_setting('statement_timeout')::interval,
		       current_setting('lock_timeout')::interval,
		       current_setting('idle_in_transaction_session_timeout')::interval,
		       current_setting('pg_trgm.similarity_threshold')::double precision
	`).Scan(&statement, &lock, &idle, &threshold)
	if err != nil {
		t.Fatal("could not read effective PostgreSQL session settings")
	}
	if statement != 3700*time.Millisecond || lock != statement || idle != statement || threshold != 0.30 {
		t.Errorf("unexpected settings on PID %d: statement=%s lock=%s idle=%s threshold=%g", pid, statement, lock, idle, threshold)
	}

	var similar, unrelated bool
	err = conn.QueryRow(ctx, "SELECT 'cat' % 'car', 'cat' % 'dog'").Scan(&similar, &unrelated)
	if err != nil || !similar || unrelated {
		t.Fatal("pg_trgm did not apply the configured similarity threshold")
	}
}

func TestPoolRejectsConnectionWhenSessionInitializationFails(t *testing.T) {
	pool := openIntegrationPool(t, dbverify.TestRuntimeURLEnv, 3*time.Second, 1)
	cfg := pool.Config()
	initialize := cfg.AfterConnect
	cfg.AfterConnect = func(ctx context.Context, conn *pgx.Conn) error {
		tx, err := conn.Begin(ctx)
		if err != nil {
			return errors.New("could not begin the test transaction")
		}
		defer tx.Rollback(ctx)
		// Abort the transaction so PostgreSQL rejects the real initialization query.
		_, _ = tx.Exec(ctx, "SELECT 1 / 0")
		return initialize(ctx, conn)
	}
	ctx, cancel := context.WithTimeout(t.Context(), 5*time.Second)
	defer cancel()
	failing, err := pgxpool.NewWithConfig(ctx, cfg)
	if err != nil {
		t.Fatal("could not create the test pool")
	}
	defer failing.Close()

	conn, err := failing.Acquire(ctx)
	if conn != nil {
		conn.Release()
		t.Fatal("pool provided a connection after initialization failed")
	}
	var output bytes.Buffer
	slog.New(slog.NewJSONHandler(&output, nil)).Error("server failed", "error", err)
	want := `"error":{"category":"database_unavailable","stage":"session_settings","sqlstate":"25P02"}`
	if !errors.Is(err, database.ErrUnavailable) || !strings.Contains(output.String(), want) || failing.Stat().TotalConns() != 0 {
		t.Fatalf("expected sanitized session initialization failure, got %s", output.String())
	}
}

func acquireSession(t *testing.T, ctx context.Context, pool *pgxpool.Pool) *pgxpool.Conn {
	t.Helper()
	conn, err := pool.Acquire(ctx)
	if err != nil {
		t.Fatal("could not acquire a PostgreSQL connection for session verification")
	}
	return conn
}
