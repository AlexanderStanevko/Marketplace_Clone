//go:build integration

package database_test

import (
	"errors"
	"reflect"
	"testing"
	"time"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/database/dbgen"
	"github.com/jackc/pgx/v5"
)

func TestPostgreSQLSchemaMatchesApprovedTablesAndTypes(t *testing.T) {
	pool := testDatabase(t, 3*time.Second)
	tables := []string{
		"banners", "cart_items", "carts", "catalog_item_genres", "catalog_item_images", "catalog_items",
		"digital_keys", "game_details", "game_variants", "genres", "gift_card_details", "homepage_sections",
		"idempotency_records", "offers", "order_item_keys", "order_items", "orders", "payments", "platforms",
		"products", "regions", "sellers", "sessions", "subscription_details", "users",
	}
	enums := []string{
		"catalog_image_type", "digital_key_status", "homepage_section_type", "idempotency_operation",
		"offer_status", "product_type", "publication_status", "seller_status", "subscription_duration_unit", "user_status",
	}
	var actualTables, actualEnums []string
	var actualViews []string
	var version int
	var major int
	var trgm, orderNumberIdentity bool

	err := pool.QueryRow(t.Context(), readTestSQL(t, "verification", "schema_expectations.sql")).Scan(&major, &trgm, &actualTables, &actualEnums, &actualViews, &version, &orderNumberIdentity)

	if err != nil {
		t.Fatal(err)
	}
	if major != 18 || !trgm || !reflect.DeepEqual(actualTables, tables) || !reflect.DeepEqual(actualEnums, enums) {
		t.Errorf("PostgreSQL %d, pg_trgm=%t; found tables %v and enums %v", major, trgm, actualTables, actualEnums)
	}
	if version != 18 || !orderNumberIdentity || !reflect.DeepEqual(actualViews, []string{
		"catalog_priced_summaries", "catalog_product_facts", "catalog_product_summaries", "catalog_variant_facts", "catalog_visible_item_genres",
		"catalog_visible_items", "catalog_visible_products", "marketplace_active_offers", "marketplace_available_keys",
		"marketplace_lowest_offers", "marketplace_offer_availability",
	}) {
		t.Errorf("migration version = %d, non-null order identity = %t, views = %v", version, orderNumberIdentity, actualViews)
	}
}

func TestTypedCatalogAndOfferReadsSharePurchaseEligibility(t *testing.T) {
	pool := testDatabase(t, 3*time.Second)
	assertTypedCatalogAndOfferReads(t, dbgen.New(pool))
}

func assertTypedCatalogAndOfferReads(t *testing.T, queries *dbgen.Queries) {
	t.Helper()
	ctx := t.Context()

	item, err := queries.GetPublishedCatalogItemBySlug(ctx, "neon-harbor")
	if err != nil {
		t.Fatal(err)
	}
	product, err := queries.GetPublishedProductBySlug(ctx, "neon-harbor-steam-global")
	if err != nil {
		t.Fatal(err)
	}
	variants, err := queries.ListPublishedProductsByCatalogItem(ctx, dbgen.ListPublishedProductsByCatalogItemParams{
		CatalogItemID: item.ID, RowLimit: 10,
	})
	if err != nil {
		t.Fatal(err)
	}
	offers, err := queries.ListProductOffers(ctx, dbgen.ListProductOffersParams{ProductID: product.ID, RowLimit: 10})
	if err != nil {
		t.Fatal(err)
	}
	minimum, err := queries.GetMinimumPurchasableOfferPrice(ctx, product.ID)
	if err != nil {
		t.Fatal(err)
	}
	count, err := queries.GetEligibleOfferAvailableKeyCount(ctx, minimum.OfferID)

	if item.ProductType != dbgen.ProductTypeGAME || item.ImageURL != "/images/neon-harbor.webp" ||
		product.CatalogItemID != item.ID || product.PlatformCode != "steam" || product.RegionCode != "global" ||
		product.ReferencePriceMinor == nil || *product.ReferencePriceMinor != 2400 ||
		len(variants) != 6 || variants[0].Slug != "neon-harbor-console-europe" {
		t.Error("catalog query did not return the expected variant and reference relationships")
	}
	if len(offers) != 3 || offers[0].OfferID != minimum.OfferID || offers[2].AvailableQuantity != 0 ||
		minimum.PriceMinor != 1500 || minimum.CurrencyCode != "EUR" || count != 2 || err != nil {
		t.Errorf("unexpected offer eligibility: list length %d, price %d, count %d", len(offers), minimum.PriceMinor, count)
	}
	unavailable, err := queries.GetPublishedProductBySlug(ctx, "canvas-workshop-global")
	if err != nil {
		t.Fatal("published product without stock should remain visible")
	}
	if unavailable.ReferencePriceMinor != nil || unavailable.ReferenceCurrency != nil {
		t.Error("missing reference price or currency did not remain null")
	}
	if _, err := queries.GetMinimumPurchasableOfferPrice(ctx, unavailable.ID); !errors.Is(err, pgx.ErrNoRows) {
		t.Error("unavailable product should have no purchasable price")
	}
	for _, slug := range []string{"foundry-notes-draft", "quiet-signal-restricted", "quiet-signal-legacy", "' OR true --"} {
		if _, err := queries.GetPublishedProductBySlug(ctx, slug); !errors.Is(err, pgx.ErrNoRows) {
			t.Errorf("expected no public product for %q", slug)
		}
	}
}
