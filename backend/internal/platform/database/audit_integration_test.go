//go:build integration

package database_test

import (
	"errors"
	"strings"
	"testing"
	"time"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/database/dbgen"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
)

func TestAuditRecognizesBrokenCrossTableInvariants(t *testing.T) {
	pool := testDatabase(t, 3*time.Second)
	audit := readTestSQL(t, "audit.sql")
	if _, err := pool.Exec(t.Context(), audit); err != nil {
		t.Fatalf("seeded database should pass the audit: %v", err)
	}
	cases := []struct{ rule, statement, excludedSlug string }{
		{"incompatible catalog detail", `
			INSERT INTO game_details (catalog_item_id, developer, publisher)
			SELECT id, 'Probe', 'Probe' FROM catalog_items WHERE slug = 'orbit-store-credit'`, "orbit-credit-eur-20"},
		{"published game missing details", `
			DELETE FROM game_details WHERE catalog_item_id =
			    (SELECT id FROM catalog_items WHERE slug = 'neon-harbor')`, "neon-harbor-steam-global"},
		{"incompatible product subtype", `
			INSERT INTO game_variants (product_id, edition)
			SELECT id, 'Standard' FROM products WHERE slug = 'orbit-credit-eur-20'`, "orbit-credit-eur-20"},
		{"published product missing details", `
			DELETE FROM game_variants WHERE product_id =
			    (SELECT id FROM products WHERE slug = 'neon-harbor-steam-global')`, "neon-harbor-steam-global"},
		{"duplicate semantic variant", `
			WITH duplicate AS (
				INSERT INTO products (catalog_item_id, platform_id, region_id, name, slug, sku)
				SELECT catalog_item_id, platform_id, region_id, name, 'audit-duplicate', 'audit_duplicate'
				FROM products WHERE slug = 'cloud-atlas-pass-annual'
				RETURNING id
			)
			INSERT INTO subscription_details (product_id, duration_value, duration_unit)
			SELECT id, 12, 'MONTH' FROM duplicate`, "cloud-atlas-pass-annual"},
		{"published catalog item missing cover", `
			DELETE FROM catalog_item_images WHERE catalog_item_id =
			    (SELECT id FROM catalog_items WHERE slug = 'canvas-workshop')`, "canvas-workshop-global"},
		{"key allocation and status mismatch", `
			UPDATE digital_keys SET status = 'SOLD', sold_at = now()
			WHERE id = '00000009-0000-4000-8000-000000000001'`, ""},
		{"order item quantity and key count mismatch", `
			UPDATE order_items SET quantity = 1, line_total_minor = unit_price_minor
			WHERE id = '00000012-0000-4000-8000-000000000001'`, ""},
		{"order total and line totals mismatch", `
			UPDATE orders SET total_minor = total_minor + 1
			WHERE id = '00000011-0000-4000-8000-000000000001'`, ""},
		{"missing or mismatched order payment", `
			UPDATE payments SET amount_minor = amount_minor + 1
			WHERE id = '00000013-0000-4000-8000-000000000001'`, ""},
		{"banner in incompatible section", `
			UPDATE banners SET section_id = (SELECT id FROM homepage_sections WHERE code = 'deals')
			WHERE id = '00000015-0000-4000-8000-000000000001'`, ""},
		{"unrecognized banner route", `
			UPDATE banners SET target_path = '/unsupported-probe'
			WHERE id = '00000015-0000-4000-8000-000000000001'`, ""},
		{"unrecognized section title key", `
			UPDATE homepage_sections SET title_key = 'homepage.UnknownProbe' WHERE code = 'deals'`, ""},
	}
	for _, tt := range cases {
		t.Run(tt.rule, func(t *testing.T) {
			tx := isolatedTransaction(t, pool)
			if _, err := tx.Exec(t.Context(), tt.statement); err != nil {
				t.Fatal("could not create the audit scenario")
			}
			if tt.excludedSlug != "" {
				if _, err := dbgen.New(tx).GetPublishedProductBySlug(t.Context(), tt.excludedSlug); !errors.Is(err, pgx.ErrNoRows) {
					t.Error("malformed published product remained visible")
				}
			}

			_, err := tx.Exec(t.Context(), audit)

			assertPostgresError(t, err, "23514", "")
			var pg *pgconn.PgError
			if !errors.As(err, &pg) || !strings.Contains(pg.Message, tt.rule) {
				t.Error("audit did not identify the expected invariant")
			}
		})
	}
}

func TestVariantIdentitySQLTypeAndOptionalDLCDetails(t *testing.T) {
	pool := testDatabase(t, 3*time.Second)
	tx := isolatedTransaction(t, pool)
	for _, tt := range []struct{ slug, key string }{
		{"neon-harbor-steam-global", "standard"},
		{"neon-harbor-expansion-steam-global", "standard"},
		{"orbit-credit-usd-25", "USD:2500"},
		{"cloud-atlas-pass-annual", "MONTH:12"},
		{"canvas-workshop-global", "SOFTWARE"},
	} {
		var kind, key string
		err := tx.QueryRow(t.Context(), `
			SELECT pg_typeof(f.variant_key)::text, f.variant_key
			FROM catalog_variant_facts f JOIN products p ON p.id = f.product_id WHERE p.slug = $1
		`, tt.slug).Scan(&kind, &key)
		if err != nil || kind != "text" || key != tt.key {
			t.Errorf("%s semantic identity = %s/%s, want text/%s", tt.slug, kind, key, tt.key)
		}
	}
	const dlc = "neon-harbor-expansion-steam-global"
	if _, err := dbgen.New(tx).GetPublishedProductBySlug(t.Context(), dlc); err != nil {
		t.Fatal("DLC should be visible without catalog-level game details")
	}
	_, err := tx.Exec(t.Context(), `
		INSERT INTO game_details (catalog_item_id, developer, publisher)
		SELECT id, 'Probe', 'Probe' FROM catalog_items WHERE slug = 'neon-harbor-expansion'
	`)
	if err != nil {
		t.Fatal("could not add optional DLC catalog details")
	}
	audit := readTestSQL(t, "audit.sql")
	if _, err := tx.Exec(t.Context(), audit); err != nil {
		t.Fatal("valid optional DLC catalog details failed the audit")
	}
	_, err = tx.Exec(t.Context(), `
		DELETE FROM game_variants WHERE product_id = (SELECT id FROM products WHERE slug = $1)
	`, dlc)
	if err != nil {
		t.Fatal("could not remove required DLC variant details")
	}
	var missing *string
	err = tx.QueryRow(t.Context(), `
		SELECT variant_key FROM catalog_variant_facts WHERE product_id = (SELECT id FROM products WHERE slug = $1)
	`, dlc).Scan(&missing)
	if err != nil || missing != nil {
		t.Error("missing variant detail must have a SQL NULL semantic identity")
	}
}
