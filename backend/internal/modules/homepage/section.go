package homepage

import "github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/catalog"

type SectionType string

const (
	Hero        SectionType = "HERO_BANNERS"
	BestSellers SectionType = "BEST_SELLERS"
	Deals       SectionType = "DEALS"
	NewArrivals SectionType = "NEW_ARRIVALS"
	Ready                   = "ready"
	Unavailable             = "unavailable"
)

type Config struct {
	ID, Code string
	Type     SectionType
	TitleKey *string
	Limit    int32
}

type Banner struct {
	ID, Title, ImagePath, TargetPath string
	Description                      *string
}

type Section struct {
	Config
	Status   string
	Banners  []Banner
	Products []catalog.ProductSummary
}
