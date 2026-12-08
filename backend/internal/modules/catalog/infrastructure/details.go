package infrastructure

import (
	"context"
	"errors"
	"strings"
	"time"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/catalog"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/database"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/database/dbgen"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/publicmedia"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Details struct{ pool *pgxpool.Pool }

func NewDetails(pool *pgxpool.Pool) *Details { return &Details{pool: pool} }

func (d *Details) ProductDetails(ctx context.Context, slug string) (catalog.ProductDetails, error) {
	var result catalog.ProductDetails
	err := database.InReadSnapshot(ctx, d.pool, func(ctx context.Context, tx dbgen.DBTX) error {
		var err error
		result, err = readDetails(ctx, dbgen.New(tx), slug)
		return err
	})
	return result, detailError(err)
}

func readDetails(ctx context.Context, q *dbgen.Queries, slug string) (catalog.ProductDetails, error) {
	row, err := q.GetProductDetails(ctx, slug)
	if errors.Is(err, pgx.ErrNoRows) {
		return catalog.ProductDetails{}, catalog.ErrProductNotFound
	}
	if err != nil {
		return catalog.ProductDetails{}, err
	}
	fact := row.CatalogProductFact
	detail := catalog.ProductDetails{
		Product: mapSummary(pricedFact(fact, row.PriceMinor, row.CurrencyCode, row.LowestPricedOfferID), row.AvailableQuantity), Description: row.Description,
		Characteristics: variantCharacteristics(row.Edition, row.FaceValueMinor, row.FaceCurrency, row.Duration, row.DurationUnit),
	}
	if row.Developer != "" {
		game := catalog.GameMetadata{Developer: row.Developer, Publisher: row.Publisher}
		if row.ReleaseDate.Valid {
			releaseDate := row.ReleaseDate.Time.Format(time.DateOnly)
			game.ReleaseDate = &releaseDate
		}
		detail.Game = &game
	}

	variants, err := q.ListDetailVariants(ctx, dbgen.ListDetailVariantsParams{
		CatalogItemID: fact.CatalogItemID, ProductID: fact.ID, ReservedSlug: catalog.FiltersSlug, RowLimit: catalog.VariantLimit + 1,
	})
	if err != nil {
		return catalog.ProductDetails{}, err
	}
	detail.HasMoreVariants = len(variants) > catalog.VariantLimit
	for _, v := range variants[:min(len(variants), catalog.VariantLimit)] {
		detail.Variants = append(detail.Variants, catalog.Variant{
			ID: v.ID.String(), Slug: v.Slug, Name: v.Name,
			Platform:               catalog.Reference{Code: v.PlatformCode, Name: v.PlatformName},
			Region:                 catalog.Reference{Code: v.RegionCode, Name: v.RegionName},
			VariantCharacteristics: variantCharacteristics(v.Edition, v.FaceValueMinor, v.FaceCurrency, v.Duration, v.DurationUnit),
		})
	}
	genres, err := q.ListDetailGenres(ctx, dbgen.ListDetailGenresParams{CatalogItemID: fact.CatalogItemID, RowLimit: catalog.GenreLimit})
	if err != nil {
		return catalog.ProductDetails{}, err
	}
	for _, genre := range genres {
		detail.Genres = append(detail.Genres, catalog.Reference{Code: genre.Code, Name: genre.Name})
	}
	artwork, err := q.ListDetailArtwork(ctx, dbgen.ListDetailArtworkParams{CatalogItemID: fact.CatalogItemID, RowLimit: catalog.ArtworkLimit})
	if err != nil {
		return catalog.ProductDetails{}, err
	}
	for _, image := range artwork {
		if publicmedia.ValidPath(image.ImageURL) {
			detail.Artwork = append(detail.Artwork, catalog.Artwork{ID: image.ID.String(), Path: image.ImageURL, Alt: image.AltText, Type: string(image.ImageType)})
		}
	}
	offers, err := q.ListProductOffers(ctx, dbgen.ListProductOffersParams{ProductID: fact.ID, RowLimit: catalog.OfferLimit + 1})
	if err != nil {
		return catalog.ProductDetails{}, err
	}
	detail.HasMoreOffers = len(offers) > catalog.OfferLimit
	for _, o := range offers[:min(len(offers), catalog.OfferLimit)] {
		detail.Offers = append(detail.Offers, catalog.Offer{
			ID: o.OfferID.String(), AvailableQuantity: o.AvailableQuantity,
			Price:  catalog.Money{AmountMinor: o.PriceMinor, Currency: o.CurrencyCode},
			Seller: catalog.Seller{ID: o.SellerID.String(), Name: o.SellerName, PositiveFeedback: o.PositiveFeedbackCount, TotalFeedback: o.TotalFeedbackCount},
		})
	}
	return detail, nil
}

func variantCharacteristics(edition string, face int64, currency string, duration int32, unit string) catalog.VariantCharacteristics {
	var result catalog.VariantCharacteristics
	if edition != "" {
		result.Edition = &edition
	}
	if face > 0 {
		result.GiftCard = &catalog.GiftCardDetails{FaceValueMinor: face, Currency: currency}
	}
	if duration > 0 {
		result.Subscription = &catalog.SubscriptionDetails{Duration: duration, Unit: unit}
	}
	return result
}

func detailError(err error) error {
	if err == nil || errors.Is(err, catalog.ErrProductNotFound) {
		return err
	}
	var postgres *pgconn.PgError
	if errors.As(err, &postgres) &&
		!strings.HasPrefix(postgres.Code, "08") && !strings.HasPrefix(postgres.Code, "53") && !strings.HasPrefix(postgres.Code, "57") {
		return err
	}
	return errors.Join(catalog.ErrDetailsUnavailable, err)
}
