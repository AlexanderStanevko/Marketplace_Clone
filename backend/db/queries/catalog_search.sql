-- name: SearchCatalog :many
WITH input AS NOT MATERIALIZED (
    SELECT lower(sqlc.arg(term)::text) AS term,
           char_length(sqlc.arg(term)::text) >= 3 AS use_trigrams,
           replace(replace(replace(lower(sqlc.arg(term)::text), '!', '!!'), '%', '!%'), '_', '!_') AS literal
),
name_hits AS (
    SELECT p.id, lower(p.name) AS name
    FROM input i CROSS JOIN products p
    WHERE i.term <> '' AND (
        (NOT i.use_trigrams AND lower(p.name) LIKE i.literal || '%' ESCAPE '!')
        OR (i.use_trigrams AND (lower(p.name) LIKE '%' || i.literal || '%' ESCAPE '!' OR lower(p.name) % i.term))
    )
    UNION ALL
    SELECT p.id, lower(item.name) AS name
    FROM input i CROSS JOIN catalog_items item JOIN products p ON p.catalog_item_id = item.id
    WHERE i.term <> '' AND (
        (NOT i.use_trigrams AND lower(item.name) LIKE i.literal || '%' ESCAPE '!')
        OR (i.use_trigrams AND (lower(item.name) LIKE '%' || i.literal || '%' ESCAPE '!' OR lower(item.name) % i.term))
    )
),
matches AS (
    SELECT hit.id, max(
        -- Class ranges cannot overlap because similarity() is in [0, 1].
        CASE WHEN hit.name = i.term THEN 6
             WHEN hit.name LIKE i.literal || '%' ESCAPE '!' THEN 4
             WHEN hit.name LIKE '%' || i.literal || '%' ESCAPE '!' THEN 2
             ELSE 0 END + similarity(hit.name, i.term)
    ) AS score
    FROM name_hits hit CROSS JOIN input i
    GROUP BY hit.id
    UNION ALL
    SELECT p.id, 0::real FROM input i CROSS JOIN products p WHERE i.term = ''
),
candidates AS MATERIALIZED (
    SELECT f.id, f.name, f.created_at, hit.score
    FROM matches hit JOIN catalog_product_facts f ON f.id = hit.id
    WHERE (cardinality(sqlc.arg(product_types)::text[]) = 0 OR f.product_type::text = ANY(sqlc.arg(product_types)::text[]))
      AND (cardinality(sqlc.arg(platforms)::text[]) = 0 OR f.platform_code = ANY(sqlc.arg(platforms)::text[]))
      AND (cardinality(sqlc.arg(regions)::text[]) = 0 OR f.region_code = ANY(sqlc.arg(regions)::text[]))
      AND (cardinality(sqlc.arg(genres)::text[]) = 0 OR EXISTS (
          SELECT FROM catalog_visible_item_genres genre
          WHERE genre.catalog_item_id = f.catalog_item_id AND genre.code = ANY(sqlc.arg(genres)::text[])
      ))
),
candidate_prices AS MATERIALIZED (
    SELECT price.product_id, price.amount, price.currency, price.offer_id
    FROM catalog_current_offers(ARRAY(SELECT id FROM candidates)) AS price(product_id, amount, currency, offer_id)
    WHERE sqlc.arg(prices_first)::boolean AND EXISTS (SELECT FROM candidates)
),
selected AS MATERIALIZED (
    SELECT candidate.*, price.amount, price.currency, price.offer_id,
           row_number() OVER (ORDER BY
               CASE WHEN sqlc.arg(sort_mode)::text = 'relevance' THEN candidate.score END DESC,
               CASE WHEN sqlc.arg(sort_mode)::text = 'newest' THEN candidate.created_at END DESC,
               CASE WHEN sqlc.arg(sort_mode)::text = 'name-asc' THEN lower(candidate.name) END ASC,
               CASE WHEN sqlc.arg(sort_mode)::text = 'name-desc' THEN lower(candidate.name) END DESC,
               CASE WHEN sqlc.arg(sort_mode)::text = 'price-asc' THEN price.amount END ASC NULLS LAST,
               CASE WHEN sqlc.arg(sort_mode)::text = 'price-desc' THEN price.amount END DESC NULLS LAST,
               candidate.id DESC
           ) AS position
    FROM candidates candidate
    LEFT JOIN candidate_prices price ON price.product_id = candidate.id
    WHERE (sqlc.narg(min_price)::bigint IS NULL OR price.amount >= sqlc.narg(min_price)::bigint)
      AND (sqlc.narg(max_price)::bigint IS NULL OR price.amount <= sqlc.narg(max_price)::bigint)
      AND CASE sqlc.arg(availability)::text
          WHEN 'in-stock' THEN price.amount IS NOT NULL
          WHEN 'sold-out' THEN price.amount IS NULL
          ELSE true END
    ORDER BY position
    LIMIT sqlc.arg(page_limit)::integer OFFSET sqlc.arg(page_offset)::integer
),
page_prices AS (
    SELECT id AS product_id, amount, currency, offer_id FROM selected WHERE sqlc.arg(prices_first)::boolean
    UNION ALL
    SELECT price.product_id, price.amount, price.currency, price.offer_id
    FROM catalog_current_offers(ARRAY(SELECT id FROM selected)) AS price(product_id, amount, currency, offer_id)
    WHERE NOT sqlc.arg(prices_first)::boolean AND EXISTS (SELECT FROM selected)
)
-- Typed zero/empty values represent an absent price only at the sqlc boundary.
SELECT sqlc.embed(facts), coalesce(price.amount, 0)::bigint AS price_minor,
       coalesce(price.currency, '')::text AS currency_code, price.offer_id::uuid AS lowest_priced_offer_id,
       coalesce((SELECT available_quantity FROM marketplace_offer_availability
                 WHERE offer_id = price.offer_id), 0)::bigint AS available_quantity
FROM selected page
JOIN catalog_product_facts facts ON facts.id = page.id
LEFT JOIN page_prices price ON price.product_id = page.id
ORDER BY page.position;

-- name: ListCatalogFilterOptions :many
SELECT kind, code, name FROM (
    (SELECT 'platform'::text AS kind, platform.code, platform.name
     FROM platforms platform WHERE platform.is_active ORDER BY platform.code LIMIT sqlc.arg(option_limit)::integer)
    UNION ALL
    (SELECT 'region'::text, region.code, region.name
     FROM regions region WHERE region.is_active ORDER BY region.code LIMIT sqlc.arg(option_limit)::integer)
    UNION ALL
    (SELECT 'genre'::text, genre.code, genre.name
     FROM genres genre
     WHERE EXISTS (
         SELECT FROM catalog_visible_item_genres link
         JOIN products product ON product.catalog_item_id = link.catalog_item_id
         JOIN catalog_visible_products visible ON visible.id = product.id
         WHERE link.code = genre.code
     )
     ORDER BY genre.code LIMIT sqlc.arg(option_limit)::integer)
) options ORDER BY kind, code;
