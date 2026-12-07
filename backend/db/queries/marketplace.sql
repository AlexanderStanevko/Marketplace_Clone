-- name: ListProductOffers :many
SELECT offer_id, seller_id, seller_name, price_minor, currency_code,
       positive_feedback_count, total_feedback_count, available_quantity
FROM marketplace_offer_availability
WHERE product_id = sqlc.arg(product_id)
ORDER BY (available_quantity = 0), price_minor, offer_id
LIMIT sqlc.arg(row_limit);

-- name: GetEligibleOfferAvailableKeyCount :one
SELECT available_quantity
FROM marketplace_offer_availability
WHERE offer_id = sqlc.arg(offer_id);

-- name: GetMinimumPurchasableOfferPrice :one
SELECT offer_id, price_minor, currency_code
FROM marketplace_offer_availability
WHERE product_id = sqlc.arg(product_id) AND available_quantity > 0
ORDER BY price_minor, offer_id
LIMIT 1;
