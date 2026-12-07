//go:build integration

package database_test

import (
	"context"
	"errors"
	"os"
	"path/filepath"
	"testing"
	"time"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/config"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/database"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/database/dbgen"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/tooling/dbverify"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/tooling/projectroot"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
)

func testDatabase(t *testing.T, timeout time.Duration) *pgxpool.Pool {
	t.Helper()
	return testDatabaseWithLimit(t, timeout, 1)
}

func testDatabaseWithLimit(t *testing.T, timeout time.Duration, limit int32) *pgxpool.Pool {
	t.Helper()
	pool := openIntegrationPool(t, dbverify.TestOwnerURLEnv, timeout, limit)
	if err := authorizeConnection(t.Context(), pool); err != nil {
		t.Fatal(err)
	}
	return pool
}

func authorizeConnection(ctx context.Context, db dbgen.DBTX) error {
	if _, err := db.Exec(ctx, "SELECT foundation_verify.assert_disposable()"); err != nil {
		return errors.New("PostgreSQL refused the integration test target. Run go run ./cmd/dbverify verify --confirm-disposable")
	}
	return nil
}

func openIntegrationPool(t *testing.T, variable string, timeout time.Duration, limit int32) *pgxpool.Pool {
	t.Helper()
	url := os.Getenv(variable)
	if url == "" {
		t.Fatal("run the protected PostgreSQL verification command")
	}
	pool, err := database.Open(t.Context(), config.Database{
		URL: url, ConnectTimeout: 5 * time.Second, QueryTimeout: timeout, MaxConns: limit,
	})
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(pool.Close)
	return pool
}

func isolatedTransaction(t *testing.T, pool *pgxpool.Pool) pgx.Tx {
	t.Helper()
	tx := beginTestTransaction(t, pool)
	if err := authorizeConnection(t.Context(), tx); err != nil {
		t.Fatal(err)
	}
	return tx
}

func beginTestTransaction(t *testing.T, pool *pgxpool.Pool) pgx.Tx {
	t.Helper()
	tx, err := pool.Begin(t.Context())
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() {
		ctx, cancel := context.WithTimeout(context.Background(), time.Second)
		defer cancel()
		_ = tx.Rollback(ctx)
	})
	return tx
}

func assertPostgresError(t *testing.T, err error, code, constraint string) {
	t.Helper()
	var postgres *pgconn.PgError
	if !errors.As(err, &postgres) {
		t.Fatalf("expected PostgreSQL error %s/%s, got %T", code, constraint, err)
	}
	if postgres.Code != code || postgres.ConstraintName != constraint {
		t.Errorf("error = %s/%s, want %s/%s", postgres.Code, postgres.ConstraintName, code, constraint)
	}
}

func readTestSQL(t *testing.T, parts ...string) string {
	t.Helper()
	root, _, err := projectroot.Resolve(os.Getenv(dbverify.TestRootEnv))
	if err != nil {
		t.Fatal(err)
	}
	data, err := os.ReadFile(filepath.Join(root, "db", filepath.Join(parts...)))
	if err != nil {
		t.Fatal("required PostgreSQL test SQL unavailable")
	}
	return string(data)
}
