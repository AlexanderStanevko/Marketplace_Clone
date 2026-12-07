//go:build integration

package database_test

import (
	"testing"
	"time"
)

func TestPostgreSQLRejectsInvalidWrites(t *testing.T) {
	pool := testDatabase(t, 3*time.Second)
	cases := []struct{ name, code, constraint, statement string }{
		{"duplicate seller offer", "23505", "offers_product_seller_uq", `
			INSERT INTO offers (product_id, seller_id, price_minor)
			SELECT product_id, seller_id, price_minor FROM offers WHERE id = '00000008-0000-4000-8000-000000000001'`},
		{"seller feedback", "23514", "sellers_feedback_ck", `
			INSERT INTO sellers (name, positive_feedback_count, total_feedback_count) VALUES ('Invalid', 2, 1)`},
		{"offer price bound", "23514", "offers_price_ck", `
			UPDATE offers SET price_minor = 1000000001 WHERE id = '00000008-0000-4000-8000-000000000001'`},
		{"reference price pairing", "23514", "products_reference_price_ck", `
			UPDATE products SET reference_currency = NULL WHERE slug = 'neon-harbor-steam-global'`},
		{"duplicate sku", "23505", "products_sku_uq", `
			UPDATE products SET sku = 'neon_steam_global' WHERE slug = 'neon-harbor-console-europe'`},
		{"duplicate email", "23505", "users_email_uq", `
			INSERT INTO users (email, password_hash, display_name)
			SELECT email, password_hash, display_name FROM users WHERE email = 'fixture-buyer@example.invalid'`},
		{"noncanonical email", "23514", "users_email_canonical_ck", `
			UPDATE users SET email = ' Fixture-Buyer@example.invalid ' WHERE email = 'fixture-buyer@example.invalid'`},
		{"session digest length", "23514", "sessions_digest_size_ck", `
			INSERT INTO sessions (user_id, token_hash, csrf_token_hash, expires_at)
			VALUES ('00000010-0000-4000-8000-000000000001', decode(repeat('00', 32), 'hex'), decode('00', 'hex'), now() + interval '1 day')`},
		{"session timestamps", "23514", "sessions_timestamps_ck", `
			INSERT INTO sessions (user_id, token_hash, csrf_token_hash, expires_at)
			VALUES ('00000010-0000-4000-8000-000000000001', decode(repeat('00', 32), 'hex'), decode(repeat('01', 32), 'hex'), now())`},
		{"cart quantity", "23514", "cart_items_quantity_ck", `
			WITH cart AS (INSERT INTO carts (user_id) VALUES ('00000010-0000-4000-8000-000000000001') RETURNING id)
			INSERT INTO cart_items (cart_id, offer_id, quantity, price_at_add_minor)
			SELECT id, '00000008-0000-4000-8000-000000000001', 11, 1500 FROM cart`},
		{"sold key without timestamp", "23514", "digital_keys_sold_state_ck", `
			UPDATE digital_keys SET status = 'SOLD' WHERE id = '00000009-0000-4000-8000-000000000001'`},
		{"duplicate key", "23505", "digital_keys_value_uq", `
			INSERT INTO digital_keys (offer_id, key_value)
			SELECT offer_id, key_value FROM digital_keys WHERE id = '00000009-0000-4000-8000-000000000001'`},
		{"cross-offer key", "23503", "order_item_keys_key_offer_fk", `
			INSERT INTO order_item_keys (order_item_id, digital_key_id, offer_id)
			VALUES ('00000012-0000-4000-8000-000000000001', '00000009-0000-4000-8000-000000000006', '00000008-0000-4000-8000-000000000001')`},
		{"cross-offer order line", "23503", "order_item_keys_item_offer_fk", `
			INSERT INTO order_item_keys (order_item_id, digital_key_id, offer_id)
			VALUES ('00000012-0000-4000-8000-000000000001', '00000009-0000-4000-8000-000000000006', '00000008-0000-4000-8000-000000000002')`},
		{"key cannot be assigned twice", "23505", "order_item_keys_key_uq", `
			WITH new_line AS (
				INSERT INTO order_items (order_id, offer_id, product_name, product_type, platform_name,
				                         region_name, seller_name, unit_price_minor, quantity, line_total_minor)
				SELECT '00000011-0000-4000-8000-000000000002', offer_id, product_name, product_type, platform_name,
				       region_name, seller_name, unit_price_minor, 1, unit_price_minor
				FROM order_items WHERE id = '00000012-0000-4000-8000-000000000001'
				RETURNING id, offer_id
			)
			INSERT INTO order_item_keys (order_item_id, digital_key_id, offer_id)
			SELECT id, '00000009-0000-4000-8000-000000000003', offer_id FROM new_line`},
		{"incorrect line total", "23514", "order_items_line_total_ck", `
			UPDATE order_items SET line_total_minor = 1 WHERE id = '00000012-0000-4000-8000-000000000001'`},
		{"duplicate order payment", "23505", "payments_order_uq", `
			INSERT INTO payments (order_id, amount_minor)
			VALUES ('00000011-0000-4000-8000-000000000001', 3700)`},
		{"unpaired replay response", "23514", "idempotency_records_response_ck", `
			INSERT INTO idempotency_records (user_id, operation, idempotency_key, request_hash, response_status, expires_at)
			VALUES ('00000010-0000-4000-8000-000000000001', 'CART_ADD', gen_random_uuid(),
			        decode(repeat('00', 32), 'hex'), 201, now() + interval '1 day')`},
		{"duplicate replay scope", "23505", "idempotency_records_scope_uq", `
			INSERT INTO idempotency_records (user_id, operation, idempotency_key, request_hash, expires_at)
			SELECT '00000010-0000-4000-8000-000000000001', 'CART_ADD', '99999999-0000-4000-8000-000000000001',
			       decode(repeat('00', 32), 'hex'), now() + interval '1 day' FROM generate_series(1, 2)`},
		{"invalid banner window", "23514", "banners_window_ck", `
			UPDATE banners SET starts_at = now(), ends_at = now() WHERE id = '00000015-0000-4000-8000-000000000001'`},
		{"historical buyer deletion", "23001", "orders_user_fk", `
			DELETE FROM users WHERE email = 'fixture-buyer@example.invalid'`},
		{"allocated key deletion", "23001", "order_item_keys_key_offer_fk", `
			DELETE FROM digital_keys WHERE id = '00000009-0000-4000-8000-000000000003'`},
	}

	for _, tt := range cases {
		t.Run(tt.name, func(t *testing.T) {
			tx := isolatedTransaction(t, pool)

			_, err := tx.Exec(t.Context(), tt.statement)

			assertPostgresError(t, err, tt.code, tt.constraint)
		})
	}
}

func TestDependentIdentityRowsCascadeWithoutDeletingOffers(t *testing.T) {
	pool := testDatabase(t, 3*time.Second)
	tx := isolatedTransaction(t, pool)
	setup := `
		INSERT INTO users (id, email, password_hash, display_name)
		SELECT '99999999-0000-4000-8000-000000000001', 'cascade-check@example.invalid', password_hash, 'Transient Buyer'
		FROM users WHERE email = 'fixture-buyer@example.invalid';
		INSERT INTO sessions (user_id, token_hash, csrf_token_hash, expires_at)
		VALUES ('99999999-0000-4000-8000-000000000001', decode(repeat('00', 32), 'hex'),
		        decode(repeat('01', 32), 'hex'), now() + interval '1 day');
		INSERT INTO carts (id, user_id)
		VALUES ('99999999-0000-4000-8000-000000000002', '99999999-0000-4000-8000-000000000001');
		INSERT INTO cart_items (cart_id, offer_id, quantity, price_at_add_minor)
		VALUES ('99999999-0000-4000-8000-000000000002', '00000008-0000-4000-8000-000000000001', 1, 1500);
		INSERT INTO idempotency_records (user_id, operation, idempotency_key, request_hash, expires_at)
		VALUES ('99999999-0000-4000-8000-000000000001', 'CART_ADD', gen_random_uuid(),
		        decode(repeat('00', 32), 'hex'), now() + interval '1 day');
	`
	if _, err := tx.Exec(t.Context(), setup); err != nil {
		t.Fatal("could not create transient cascade data")
	}

	if _, err := tx.Exec(t.Context(), "DELETE FROM users WHERE email='cascade-check@example.invalid'"); err != nil {
		t.Fatal("could not delete the transient buyer")
	}

	var clean, offerRetained bool
	err := tx.QueryRow(t.Context(), `
		SELECT NOT EXISTS (SELECT FROM sessions WHERE user_id = '99999999-0000-4000-8000-000000000001')
		   AND NOT EXISTS (SELECT FROM carts WHERE user_id = '99999999-0000-4000-8000-000000000001')
		   AND NOT EXISTS (SELECT FROM cart_items WHERE cart_id = '99999999-0000-4000-8000-000000000002')
		   AND NOT EXISTS (SELECT FROM idempotency_records WHERE user_id = '99999999-0000-4000-8000-000000000001'),
		   EXISTS (SELECT FROM offers WHERE id = '00000008-0000-4000-8000-000000000001')
	`).Scan(&clean, &offerRetained)
	if err != nil || !clean || !offerRetained {
		t.Fatalf("cascade result = %t, retained offer = %t, query error type = %T", clean, offerRetained, err)
	}
}
