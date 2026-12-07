-- Synthetic purchase metadata only. Compare fingerprints across restart and reseed.
SELECT md5(ROW(purchase.order_number, purchase.total_minor, item.quantity, payment.id, payment.amount_minor,
               key.id, key.status, key.sold_at, key.updated_at,
               (SELECT count(*) FROM orders), (SELECT count(*) FROM digital_keys))::text)
FROM orders purchase
JOIN order_items item ON item.order_id = purchase.id
JOIN payments payment ON payment.order_id = purchase.id
JOIN order_item_keys assignment ON assignment.order_item_id = item.id
JOIN digital_keys key ON key.id = assignment.digital_key_id
WHERE purchase.id = '99999999-0000-4000-8000-000000000001' AND key.status = 'SOLD';
