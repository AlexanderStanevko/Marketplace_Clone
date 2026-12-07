package infrastructure

import (
	"context"
	"errors"
	"regexp"
	"time"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/homepage"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/database/dbgen"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/publicmedia"
	"github.com/jackc/pgx/v5/pgtype"
)

type Content struct{ queries *dbgen.Queries }

func New(queries *dbgen.Queries) *Content { return &Content{queries: queries} }

var safeTarget = regexp.MustCompile(`^/(?:products(?:/[a-z0-9]+(?:-[a-z0-9]+)*)?)?$`)

func (c *Content) Sections(ctx context.Context, limit int32) ([]homepage.Config, error) {
	rows, err := c.queries.ListActiveHomepageSections(ctx, limit)
	if err != nil {
		return nil, err
	}
	configs := make([]homepage.Config, 0, len(rows))
	for _, row := range rows {
		configs = append(configs, homepage.Config{ID: row.ID.String(), Code: row.Code, Type: homepage.SectionType(row.SectionType), TitleKey: row.TitleKey, Limit: row.ItemsLimit})
	}
	return configs, nil
}

func (c *Content) Banners(ctx context.Context, id string, now time.Time, limit int32) ([]homepage.Banner, error) {
	var sectionID pgtype.UUID
	if err := sectionID.Scan(id); err != nil {
		return nil, err
	}
	rows, err := c.queries.ListPublishedHomepageBanners(ctx, dbgen.ListPublishedHomepageBannersParams{
		SectionID: sectionID, AsOf: pgtype.Timestamptz{Time: now, Valid: true}, ItemLimit: limit,
	})
	if err != nil {
		return nil, err
	}
	banners := make([]homepage.Banner, 0, len(rows))
	for _, row := range rows {
		if !publicmedia.ValidPath(row.ImageURL) || len(row.TargetPath) > 512 || !safeTarget.MatchString(row.TargetPath) {
			return nil, errors.New("invalid public banner content")
		}
		banners = append(banners, homepage.Banner{ID: row.ID.String(), Title: row.Title, Description: row.Description, ImagePath: row.ImageURL, TargetPath: row.TargetPath})
	}
	return banners, nil
}
