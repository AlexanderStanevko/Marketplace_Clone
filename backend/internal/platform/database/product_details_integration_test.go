//go:build integration

package database_test

import (
	"context"
	"errors"
	"reflect"
	"testing"
	"time"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/catalog"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/catalog/infrastructure"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/database/dbgen"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/tooling/dbverify"
)

const neonDetailSlug = "neon-harbor-steam-global"

func TestRestrictedProductDetailsUsePublicCharacteristicsAndSharedPricing(t *testing.T) {
	pool := openIntegrationPool(t, dbverify.TestRuntimeURLEnv, 3*time.Second, 1)
	read := infrastructure.NewDetails(pool)
	summaries := infrastructure.New(dbgen.New(pool))

	for _, tt := range []struct {
		slug        string
		productType catalog.ProductType
		price       int64
		description func(catalog.ProductDetails) bool
	}{
		{neonDetailSlug, catalog.Game, 1500, func(d catalog.ProductDetails) bool {
			return d.Characteristics.Edition != nil && *d.Characteristics.Edition == "Standard" && d.Game != nil && len(d.Genres) > 0
		}},
		{"neon-harbor-expansion-steam-global", catalog.DLC, 700, func(d catalog.ProductDetails) bool {
			return d.Characteristics.Edition != nil && d.Game == nil
		}},
		{"orbit-credit-usd-25", catalog.GiftCard, 2300, func(d catalog.ProductDetails) bool {
			return d.Characteristics.GiftCard != nil && d.Characteristics.GiftCard.Currency == "USD" && d.Characteristics.GiftCard.FaceValueMinor == 2500
		}},
		{"cloud-atlas-pass-annual", catalog.Subscription, 900, func(d catalog.ProductDetails) bool {
			return d.Characteristics.Subscription != nil && d.Characteristics.Subscription.Unit == "YEAR"
		}},
		{"canvas-workshop-global", catalog.Software, 0, func(d catalog.ProductDetails) bool {
			return d.Game == nil && d.Characteristics == (catalog.VariantCharacteristics{}) && len(d.Offers) == 0
		}},
	} {
		t.Run(tt.slug, func(t *testing.T) {
			detail, err := read.ProductDetails(t.Context(), tt.slug)

			if err != nil || detail.Product.Type != tt.productType || detail.Description == "" || !tt.description(detail) {
				t.Fatalf("unexpected details: %+v, %v", detail, err)
			}
			price := detail.Product.Price
			if tt.price == 0 && price != nil || tt.price != 0 && (price == nil || price.AmountMinor != tt.price || price.Currency != "EUR") {
				t.Fatalf("unexpected settlement price: %v", price)
			}
			for _, criteria := range []catalog.Criteria{{}, {Query: detail.Product.Name}} {
				rows, err := summaries.Page(t.Context(), criteria, 0, 48)
				if err != nil {
					t.Fatal(err)
				}
				matches := 0
				for _, item := range rows {
					if item.Slug == tt.slug && reflect.DeepEqual(item, detail.Product) {
						matches++
					}
				}
				if matches != 1 {
					t.Errorf("catalog/search summary differs for %+v", criteria)
				}
			}
		})
	}
	for _, slug := range []string{"foundry-notes-draft", "quiet-signal-restricted", "quiet-signal-legacy", "unknown-product"} {
		if _, err := read.ProductDetails(t.Context(), slug); !errors.Is(err, catalog.ErrProductNotFound) {
			t.Errorf("%s returned %v", slug, err)
		}
	}
}

func TestProductDetailsOfferOrderingAndVisibleSiblings(t *testing.T) {
	pool := openIntegrationPool(t, dbverify.TestRuntimeURLEnv, 3*time.Second, 1)
	read := infrastructure.NewDetails(pool)

	detail, err := read.ProductDetails(t.Context(), neonDetailSlug)

	if err != nil || len(detail.Offers) != 3 || detail.HasMoreOffers || len(detail.Variants) != 5 || detail.HasMoreVariants {
		t.Fatalf("unexpected offers or variants: %+v, %v", detail, err)
	}
	for index, name := range []string{"Aurora Keys", "Relay Digital", "Quiet Terminal"} {
		offer := detail.Offers[index]
		if offer.Seller.Name != name || offer.Purchasable() != (index < 2) {
			t.Fatalf("unexpected offer order: %+v", detail.Offers)
		}
	}
	for _, variant := range detail.Variants {
		if variant.Slug == neonDetailSlug || variant.Edition == nil || variant.Platform.Code == "" || variant.Region.Code == "" {
			t.Fatalf("unexpected sibling: %+v", variant)
		}
	}
}

func TestProductDetailsDeadlineAlsoBoundsPoolAcquisition(t *testing.T) {
	pool := openIntegrationPool(t, dbverify.TestRuntimeURLEnv, 3*time.Second, 1)
	conn, err := pool.Acquire(t.Context())
	if err != nil {
		t.Fatal(err)
	}
	defer conn.Release()
	ctx, cancel := context.WithTimeout(t.Context(), 30*time.Millisecond)
	defer cancel()

	_, err = infrastructure.NewDetails(pool).ProductDetails(ctx, neonDetailSlug)

	if !errors.Is(err, catalog.ErrDetailsUnavailable) || !errors.Is(err, context.DeadlineExceeded) {
		t.Fatalf("expected a bounded unavailable acquisition, got %v", err)
	}
}
