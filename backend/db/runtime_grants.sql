-- The runtime_role is an existing login created by the operator.
\set ON_ERROR_STOP on
\if :{?runtime_role}
\else
DO $$ BEGIN RAISE EXCEPTION 'runtime_role is required'; END $$;
\endif
\if :{?target_database}
\else
DO $$ BEGIN RAISE EXCEPTION 'target_database is required'; END $$;
\endif
SELECT current_database() = :'target_database' AND session_user = current_user
   AND EXISTS (SELECT FROM pg_database WHERE datname = current_database() AND pg_get_userbyid(datdba) = current_user)
   AND EXISTS (
       SELECT FROM pg_roles role
       WHERE rolname = :'runtime_role' AND rolname <> current_user AND rolcanlogin AND NOT rolinherit
         AND NOT rolsuper AND NOT rolcreatedb AND NOT rolcreaterole AND NOT rolreplication AND NOT rolbypassrls
         AND NOT EXISTS (SELECT FROM pg_auth_members membership WHERE member = role.oid)
         AND NOT EXISTS (
             SELECT FROM pg_class relation
             WHERE relnamespace = 'public'::regnamespace AND relowner = role.oid
         )
   ) AS valid_target \gset
\if :valid_target
\else
DO $$ BEGIN RAISE EXCEPTION 'runtime grants refused the database, owner or login'; END $$;
\endif

GRANT CONNECT ON DATABASE :"target_database" TO :"runtime_role";
GRANT USAGE ON SCHEMA public TO :"runtime_role";
GRANT SELECT ON catalog_items, products, platforms, regions, catalog_item_images,
    catalog_visible_items, catalog_visible_products, marketplace_offer_availability TO :"runtime_role";
GRANT SELECT ON catalog_product_summaries TO :"runtime_role";
GRANT SELECT ON catalog_product_facts, catalog_visible_item_genres TO :"runtime_role";
GRANT SELECT (id, code, name) ON genres TO :"runtime_role";
GRANT SELECT (catalog_item_id, developer, publisher, release_date) ON game_details TO :"runtime_role";
GRANT SELECT (product_id, edition) ON game_variants TO :"runtime_role";
GRANT SELECT (product_id, face_value_minor, currency_code) ON gift_card_details TO :"runtime_role";
GRANT SELECT (product_id, duration_value, duration_unit) ON subscription_details TO :"runtime_role";
GRANT SELECT (id, code, section_type, title_key, items_limit, is_active, sort_order)
    ON homepage_sections TO :"runtime_role";
GRANT SELECT (id, section_id, title, description, image_url, target_path, is_active, starts_at, ends_at, sort_order)
    ON banners TO :"runtime_role";
GRANT EXECUTE ON FUNCTION marketplace_completed_units() TO :"runtime_role";
GRANT EXECUTE ON FUNCTION catalog_current_prices(uuid[]) TO :"runtime_role";
GRANT SELECT ON catalog_priced_summaries TO :"runtime_role";
GRANT EXECUTE ON FUNCTION catalog_current_offers(uuid[]) TO :"runtime_role";
GRANT EXECUTE ON FUNCTION identity_register(text, text, text),
    identity_credentials(text), identity_start_session(uuid, bytea, bytea),
    identity_session(bytea), identity_revoke_session(bytea) TO :"runtime_role";
GRANT EXECUTE ON FUNCTION cart_lock_buyer(uuid), cart_lock_offers(uuid[]) TO :"runtime_role";
GRANT SELECT (id, product_id, seller_id, price_minor, status) ON offers TO :"runtime_role";
GRANT SELECT (id, name, status) ON sellers TO :"runtime_role";
GRANT SELECT (id, user_id, version, updated_at), INSERT (user_id), UPDATE (version, updated_at) ON carts TO :"runtime_role";
GRANT SELECT (cart_id, offer_id, quantity, price_at_add_minor, updated_at),
    INSERT (cart_id, offer_id, quantity, price_at_add_minor), UPDATE (quantity, updated_at), DELETE
    ON cart_items TO :"runtime_role";
GRANT SELECT (user_id, operation, idempotency_key, request_hash, expires_at, response_status, response_payload),
    INSERT (user_id, operation, idempotency_key, request_hash, expires_at),
    UPDATE (response_status, response_payload) ON idempotency_records TO :"runtime_role";
GRANT EXECUTE ON FUNCTION checkout_lock_offers(uuid[]), checkout_lock_keys(uuid, uuid),
    checkout_write_purchase(uuid, uuid, uuid[]), order_history(uuid, uuid, integer),
    order_details(uuid, uuid), order_keys(uuid, uuid) TO :"runtime_role";
