package application

import (
	"context"
	"errors"
	"log/slog"
	"slices"
	"time"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/catalog"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/homepage"
)

const (
	maxSections = 48
	maxItems    = 48
)

var ErrConfiguration = errors.New("homepage configuration unavailable")

type Content interface {
	Sections(context.Context, int32) ([]homepage.Config, error)
	Banners(context.Context, string, time.Time, int32) ([]homepage.Banner, error)
}

type Collections interface {
	BestSellers(context.Context, int32) ([]catalog.ProductSummary, error)
	Deals(context.Context, int32) ([]catalog.ProductSummary, error)
	NewArrivals(context.Context, int32) ([]catalog.ProductSummary, error)
}

type Service struct {
	content      Content
	products     Collections
	now          func() time.Time
	logger       *slog.Logger
	queryTimeout time.Duration
}

func New(content Content, products Collections, now func() time.Time, logger *slog.Logger, queryTimeout time.Duration) *Service {
	return &Service{content: content, products: products, now: now, logger: logger, queryTimeout: queryTimeout}
}

func (s *Service) List(ctx context.Context) ([]homepage.Section, error) {
	configCtx, cancel := context.WithTimeout(ctx, s.queryTimeout)
	configs, err := s.content.Sections(configCtx, maxSections+1)
	configError := configCtx.Err()
	cancel()
	if err != nil || configError != nil || len(configs) > maxSections {
		return nil, ErrConfiguration
	}
	for _, config := range configs {
		if !valid(config) {
			return nil, ErrConfiguration
		}
	}
	now := s.now().UTC()
	result := make([]homepage.Section, 0, len(configs))
	for _, config := range configs {
		result = append(result, s.readSection(ctx, config, now))
	}
	return result, nil
}

func (s *Service) readSection(ctx context.Context, config homepage.Config, now time.Time) homepage.Section {
	unavailable := homepage.Section{Config: config, Status: homepage.Unavailable}
	if ctx.Err() != nil {
		return unavailable
	}

	readCtx, cancel := context.WithTimeout(ctx, s.queryTimeout)
	defer cancel()
	section := homepage.Section{Config: config, Status: homepage.Ready}
	var err error
	switch config.Type {
	case homepage.Hero:
		section.Banners, err = s.content.Banners(readCtx, config.ID, now, config.Limit)
	case homepage.BestSellers:
		section.Products, err = s.products.BestSellers(readCtx, config.Limit)
	case homepage.Deals:
		section.Products, err = s.products.Deals(readCtx, config.Limit)
	case homepage.NewArrivals:
		section.Products, err = s.products.NewArrivals(readCtx, config.Limit)
	}
	if err != nil || readCtx.Err() != nil {
		s.logger.WarnContext(ctx, "homepage section unavailable", "section_id", config.ID, "section_type", config.Type)
		return unavailable
	}
	return section
}

func valid(config homepage.Config) bool {
	if config.Limit < 1 || config.Limit > maxItems {
		return false
	}
	if !slices.Contains([]homepage.SectionType{homepage.Hero, homepage.BestSellers, homepage.Deals, homepage.NewArrivals}, config.Type) {
		return false
	}
	return config.TitleKey == nil || slices.Contains([]string{"homepage.bestSellers", "homepage.deals", "homepage.newArrivals"}, *config.TitleKey)
}
