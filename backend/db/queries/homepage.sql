-- name: ListActiveHomepageSections :many
SELECT id, code, section_type, title_key, items_limit
FROM homepage_sections
WHERE is_active
ORDER BY sort_order, id
LIMIT sqlc.arg(section_limit)::integer;

-- name: ListPublishedHomepageBanners :many
SELECT id, title, description, image_url, target_path
FROM banners
WHERE section_id = sqlc.arg(section_id)
  AND is_active
  AND (starts_at IS NULL OR starts_at <= sqlc.arg(as_of)::timestamptz)
  AND (ends_at IS NULL OR sqlc.arg(as_of)::timestamptz < ends_at)
ORDER BY sort_order, id
LIMIT sqlc.arg(item_limit)::integer;
