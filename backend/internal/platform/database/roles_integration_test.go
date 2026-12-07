//go:build integration

package database_test

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/database/dbgen"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/tooling/dbverify"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
)

type testIdentity struct {
	database, marker, role string
}

func currentTestIdentity(ctx context.Context, db dbgen.DBTX) (testIdentity, error) {
	var identity testIdentity
	err := db.QueryRow(ctx, `
		SELECT current_database(),
		       COALESCE(shobj_description(d.oid, 'pg_database'), ''),
		       current_user
		FROM pg_database d WHERE d.datname = current_database()
	`).Scan(&identity.database, &identity.marker, &identity.role)
	return identity, err
}

func TestGuardRejectsUnmarkedDatabase(t *testing.T) {
	pool := openIntegrationPool(t, dbverify.TestRefusedURLEnv, time.Second, 1)

	_, err := pool.Exec(t.Context(), "SELECT foundation_verify.assert_disposable()")

	assertPostgresError(t, err, "3F000", "")
}

func TestRestrictedRuntimeReadsAndEffectivePermissions(t *testing.T) {
	owner := testDatabase(t, 3*time.Second)
	runtime := openIntegrationPool(t, dbverify.TestRuntimeURLEnv, 3*time.Second, 1)
	identity, err := currentTestIdentity(t.Context(), owner)
	if err != nil || identity.role != "marketplace_verify_owner" || identity.marker == "" {
		t.Fatal("could not identify the authorized owner connection")
	}
	identity.role = "marketplace_verify_runtime"
	read, err := currentTestIdentity(t.Context(), runtime)
	if err != nil || read != identity {
		t.Fatal("restricted login did not connect to the authorized database")
	}
	assertTypedCatalogAndOfferReads(t, dbgen.New(runtime))

	var historicalExists, publicCanExecute, runtimeCanExecute bool
	err = runtime.QueryRow(t.Context(), `
		SELECT to_regprocedure('public.marketplace_completed_units(timestamptz,timestamptz)') IS NOT NULL,
		       EXISTS (
		           SELECT FROM pg_proc p, aclexplode(p.proacl) acl
		           WHERE p.oid = 'public.marketplace_completed_units()'::regprocedure
		             AND acl.grantee = 0 AND acl.privilege_type = 'EXECUTE'
		       ),
		       has_function_privilege('public.marketplace_completed_units()', 'EXECUTE')
	`).Scan(&historicalExists, &publicCanExecute, &runtimeCanExecute)
	if err != nil || historicalExists || publicCanExecute || !runtimeCanExecute {
		t.Fatalf("unexpected sales function privileges: historical=%t public=%t runtime=%t, %v",
			historicalExists, publicCanExecute, runtimeCanExecute, err)
	}

	for _, tt := range []struct{ name, statement string }{
		{"raw keys", "SELECT key_value FROM digital_keys WHERE false"},
		{"password hashes", "SELECT password_hash FROM users WHERE false"},
		{"session hashes", "SELECT token_hash FROM sessions WHERE false"},
		{"CSRF hashes", "SELECT csrf_token_hash FROM sessions WHERE false"},
		{"buyer order ownership", "SELECT user_id FROM orders WHERE false"},
		{"raw order lines", "SELECT order_id FROM order_items WHERE false"},
		{"payment history", "SELECT order_id FROM payments WHERE false"},
		{"historical sales clock", "SELECT * FROM public.marketplace_completed_units_at('2026-12-04T00:00:00Z'::timestamptz)"},
		{"insert", "INSERT INTO genres (name, code) VALUES ('Probe', 'verify-permissions')"},
		{"update", "UPDATE products SET name = name WHERE false"},
		{"delete", "DELETE FROM products WHERE false"},
		{"create schema object", "CREATE TABLE public.verify_permissions (id integer)"},
		{"alter schema object", "ALTER TABLE public.products ADD COLUMN verify_permissions integer"},
	} {
		t.Run(tt.name, func(t *testing.T) {
			tx := beginTestTransaction(t, runtime)
			actual, err := currentTestIdentity(t.Context(), tx)
			if err != nil || actual != identity {
				t.Fatal("permission probe connection did not match the authorized database")
			}

			_, err = tx.Exec(t.Context(), tt.statement)

			assertPostgresError(t, err, "42501", "")
		})
	}
}

func TestEligibleStockDistinguishesZeroFromNoRow(t *testing.T) {
	pool := testDatabase(t, 3*time.Second)
	queries := dbgen.New(pool)

	for _, tt := range []struct {
		name, id string
		count    int64
		absent   bool
	}{
		{"eligible with stock", "00000008-0000-4000-8000-000000000001", 2, false},
		{"eligible but sold out", "00000008-0000-4000-8000-000000000005", 0, false},
		{"inactive seller", "00000008-0000-4000-8000-000000000003", 0, true},
		{"inactive offer", "00000008-0000-4000-8000-000000000004", 0, true},
		{"nonvisible product", "00000008-0000-4000-8000-000000000011", 0, true},
		{"missing offer", "99999999-0000-4000-8000-000000000099", 0, true},
	} {
		t.Run(tt.name, func(t *testing.T) {
			var offerID pgtype.UUID
			if err := offerID.Scan(tt.id); err != nil {
				t.Fatal(err)
			}

			count, err := queries.GetEligibleOfferAvailableKeyCount(t.Context(), offerID)

			if tt.absent {
				if !errors.Is(err, pgx.ErrNoRows) {
					t.Error("ineligible or unknown offer returned a row")
				}
			} else if err != nil || count != tt.count {
				t.Errorf("eligible count = %d, want %d", count, tt.count)
			}
		})
	}
}
