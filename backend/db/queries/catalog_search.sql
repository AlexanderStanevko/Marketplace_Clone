-- name: SearchCatalog :many
WITH input AS NOT MATERIALIZED (
    SELECT lower(sqlc.arg(term)::text) AS term,
           char_length(sqlc.arg(term)::text) >= 3 AS use_substrings,
           lower(sqlc.arg(term)::text) ~ '^[[:alnum:]]+( [[:alnum:]]+)*$' AS use_words,
           replace(replace(replace(lower(sqlc.arg(term)::text), '!', '!!'), '%', '!%'), '_', '!_') AS literal
),
search_names AS NOT MATERIALIZED (
    SELECT p.id, false AS is_item, lower(p.name) AS name FROM products p WHERE p.status = 'PUBLISHED'
    UNION ALL
    SELECT item.id, true, lower(item.name) FROM catalog_items item WHERE item.status = 'PUBLISHED'
),
literal_hits AS MATERIALIZED (
    SELECT n.id, n.is_item,
           CASE WHEN n.name = i.term THEN 12
                WHEN i.use_words AND strpos(words.bounded, ' ' || i.term || ' ') > 0 THEN 10
                WHEN n.name LIKE i.literal || '%' ESCAPE '!'
                  OR (i.use_words AND strpos(words.bounded, ' ' || i.term) > 0) THEN 8
                ELSE 6 END
           + CASE WHEN n.name LIKE i.literal || '%' ESCAPE '!' THEN 0.5 ELSE 0 END
           + similarity(n.name, i.term) / 4.0 AS score
    FROM input i CROSS JOIN search_names n
    CROSS JOIN LATERAL (SELECT ' ' || regexp_replace(n.name, '[^[:alnum:]]+', ' ', 'g') || ' ' AS bounded) words
    WHERE i.term <> '' AND (
        (NOT i.use_substrings AND n.name LIKE i.literal || '%' ESCAPE '!')
        OR (i.use_substrings AND n.name LIKE '%' || i.literal || '%' ESCAPE '!')
    )
),
query_words AS MATERIALIZED (
    SELECT DISTINCT word, char_length(word) AS size,
           char_length(word) >= 4 AND word ~ '^[[:alpha:]]+$' AS can_fuzz,
           CASE WHEN char_length(word) < 6 THEN 2 ELSE 1 END AS substitution_cost
    FROM input i CROSS JOIN LATERAL unnest(string_to_array(i.term, ' ')) AS parts(word)
    WHERE i.use_substrings AND i.use_words
),
name_words AS MATERIALIZED (
    SELECT n.id, n.is_item, parts.word
    FROM search_names n
    CROSS JOIN LATERAL unnest(regexp_split_to_array(n.name, '[^[:alnum:]]+')) AS parts(word)
    WHERE EXISTS (SELECT FROM query_words) AND parts.word <> ''
      AND NOT EXISTS (SELECT FROM literal_hits hit WHERE hit.id = n.id AND hit.is_item = n.is_item)
),
-- Evaluate approximate matches once per distinct word. Length and character
-- overlap exclude impossible edits without requiring a trigram match.
word_scores AS MATERIALIZED (
    SELECT v.word, q.word AS query_word,
           CASE WHEN v.word = q.word THEN 10
                WHEN starts_with(v.word, q.word) THEN 8
                WHEN q.size >= 3 AND strpos(v.word, q.word) > 0 THEN 6
                WHEN q.can_fuzz AND abs(char_length(v.word) - q.size) <= 2
                  AND v.word ~ '^[[:alpha:]]+$'
                  AND char_length(translate(q.word, v.word, '')) <= 2
                  AND char_length(translate(v.word, q.word, '')) <= 2
                THEN CASE WHEN similarity(q.word, v.word) >= 0.4 THEN 4 + similarity(q.word, v.word)
                          -- For 4–5 letters, allow a single substitution or two
                          -- insertions/deletions, including adjacent swaps.
                          ELSE greatest(0, 3 - levenshtein_less_equal(q.word, v.word, 1, 1, q.substitution_cost, 2)) END
                ELSE 0 END AS score
    FROM (SELECT DISTINCT word FROM name_words) v CROSS JOIN query_words q
),
best_word_scores AS (
    SELECT n.id, n.is_item, s.query_word, max(s.score) AS score
    FROM name_words n JOIN word_scores s ON s.word = n.word AND s.score > 0
    GROUP BY n.id, n.is_item, s.query_word
),
name_hits AS (
    SELECT id, is_item, score FROM literal_hits
    UNION ALL
    -- Require every query word in one name. Rank by the weakest match class,
    -- then use the other word scores to distinguish ties within the class.
    SELECT id, is_item, min(score) + avg(score) / 100
    FROM best_word_scores
    GROUP BY id, is_item
    HAVING count(*) = (SELECT count(*) FROM query_words)
),
product_hits AS (
    SELECT id, score FROM name_hits WHERE NOT is_item
    UNION ALL
    SELECT p.id, h.score FROM name_hits h JOIN products p ON p.catalog_item_id = h.id WHERE h.is_item
),
matches AS (
    SELECT id, max(score) AS score FROM product_hits GROUP BY id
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
