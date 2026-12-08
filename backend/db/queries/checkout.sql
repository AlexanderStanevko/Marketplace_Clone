-- name: LockCheckoutOffers :exec
SELECT checkout_lock_offers(sqlc.arg(offer_ids)::uuid[]);

-- name: LockCheckoutKeys :one
SELECT checkout_lock_keys(sqlc.arg(buyer)::uuid, sqlc.arg(basket)::uuid)::uuid[];

-- name: WriteCheckoutPurchase :one
SELECT checkout_write_purchase(sqlc.arg(buyer)::uuid, sqlc.arg(basket)::uuid, sqlc.arg(keys)::uuid[])::jsonb;

-- name: OrderHistory :one
SELECT order_history(sqlc.arg(buyer)::uuid, sqlc.narg(cursor_id)::uuid, sqlc.arg(page_size)::integer)::jsonb;

-- name: OrderDetails :one
SELECT order_details(sqlc.arg(buyer)::uuid, sqlc.arg(purchase_id)::uuid)::jsonb;

-- name: OrderKeys :one
SELECT order_keys(sqlc.arg(buyer)::uuid, sqlc.arg(purchase_id)::uuid)::jsonb;
