-- Cross-table invariants for seed validation and controlled maintenance.
-- Raise only invariant labels and counts so failures cannot disclose keys or buyer data.
DO $audit$
DECLARE
    summary text;
BEGIN
    WITH violations AS (
        SELECT 'incompatible catalog detail' AS rule
        FROM game_details detail
        JOIN catalog_items item ON item.id = detail.catalog_item_id
        WHERE item.product_type NOT IN ('GAME', 'DLC')
        UNION ALL
        SELECT 'published game missing details'
        FROM catalog_items item
        WHERE item.product_type = 'GAME' AND item.status = 'PUBLISHED'
          AND NOT EXISTS (SELECT 1 FROM game_details detail WHERE detail.catalog_item_id = item.id)
        UNION ALL
        SELECT 'incompatible product subtype'
        FROM catalog_variant_facts facts WHERE NOT facts.compatible
        UNION ALL
        SELECT 'published product missing details'
        FROM catalog_variant_facts facts
        JOIN products product ON product.id = facts.product_id
        WHERE product.status = 'PUBLISHED' AND (facts.variant_key IS NULL OR NOT facts.has_required_item_details)
        UNION ALL
        SELECT 'duplicate semantic variant'
        FROM catalog_variant_facts
        WHERE variant_key IS NOT NULL
        GROUP BY catalog_item_id, platform_id, region_id, variant_key
        HAVING count(*) > 1
        UNION ALL
        SELECT 'published catalog item missing cover'
        FROM catalog_items item
        WHERE item.status = 'PUBLISHED' AND NOT EXISTS (
            SELECT 1 FROM catalog_item_images image WHERE image.catalog_item_id = item.id AND image.image_type = 'COVER'
        )
        UNION ALL
        SELECT 'key allocation and status mismatch'
        FROM digital_keys key
        LEFT JOIN order_item_keys assignment ON assignment.digital_key_id = key.id
        WHERE (key.status = 'SOLD') <> (assignment.digital_key_id IS NOT NULL)
        UNION ALL
        SELECT 'order item quantity and key count mismatch'
        FROM order_items item LEFT JOIN order_item_keys assignment ON assignment.order_item_id = item.id
        GROUP BY item.id, item.quantity
        HAVING count(assignment.digital_key_id) <> item.quantity
        UNION ALL
        SELECT 'order total and line totals mismatch'
        FROM orders purchase LEFT JOIN order_items item ON item.order_id = purchase.id
        GROUP BY purchase.id, purchase.total_minor
        HAVING sum(item.line_total_minor) IS DISTINCT FROM purchase.total_minor
        UNION ALL
        SELECT 'missing or mismatched order payment'
        FROM orders purchase LEFT JOIN payments payment ON payment.order_id = purchase.id
        WHERE payment.amount_minor IS DISTINCT FROM purchase.total_minor
           OR payment.currency_code IS DISTINCT FROM purchase.currency_code
        UNION ALL
        SELECT 'banner in incompatible section'
        FROM banners banner JOIN homepage_sections section ON section.id = banner.section_id
        WHERE section.section_type <> 'HERO_BANNERS'
        UNION ALL
        SELECT 'unrecognized banner route'
        FROM banners
        WHERE target_path !~ '^(/|/products(/[a-z0-9]+(-[a-z0-9]+)*)?)$'
        UNION ALL
        SELECT 'unrecognized section title key'
        FROM homepage_sections
        WHERE title_key IS NOT NULL AND title_key <> CASE section_type
            WHEN 'HERO_BANNERS' THEN 'homepage.hero'
            WHEN 'BEST_SELLERS' THEN 'homepage.bestSellers'
            WHEN 'DEALS' THEN 'homepage.deals'
            WHEN 'NEW_ARRIVALS' THEN 'homepage.newArrivals'
        END
    ), counts AS (
        SELECT rule, count(*) AS total FROM violations GROUP BY rule
    )
    SELECT string_agg(format('%s (%s)', rule, total), ', ' ORDER BY rule) INTO summary FROM counts;

    IF summary IS NOT NULL THEN
        RAISE EXCEPTION 'database integrity audit failed: %', summary USING ERRCODE = 'check_violation';
    END IF;
END
$audit$;
