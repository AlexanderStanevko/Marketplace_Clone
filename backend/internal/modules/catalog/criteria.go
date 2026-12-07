package catalog

import (
	"strings"
	"unicode"
	"unicode/utf8"
)

type Sort string
type Availability string

const (
	Relevance Sort = "relevance"
	Newest    Sort = "newest"
	NameAsc   Sort = "name-asc"
	NameDesc  Sort = "name-desc"
	PriceAsc  Sort = "price-asc"
	PriceDesc Sort = "price-desc"

	All     Availability = "all"
	InStock Availability = "in-stock"
	SoldOut Availability = "sold-out"

	MaxSearchCharacters = 100
	MaxMoneyMinor       = 1_000_000_000
	MaxFilterValues     = 8
	MaxReferenceLength  = 50
	MaxFilterOptions    = 128
	SuggestionLimit     = 8
)

func ProductTypes() []ProductType { return []ProductType{Game, DLC, GiftCard, Subscription, Software} }

type Criteria struct {
	Query                      string
	Types                      []ProductType
	Platforms, Regions, Genres []string
	MinPrice, MaxPrice         *int64
	Availability               Availability
	Sort                       Sort
}

func (c Criteria) Order() Sort {
	if c.Sort == "" || c.Sort == Relevance {
		if c.Query == "" {
			return Newest
		}
		return Relevance
	}
	return c.Sort
}

func (c Criteria) PricesFirst() bool {
	return c.MinPrice != nil || c.MaxPrice != nil || c.Availability == InStock ||
		c.Availability == SoldOut || c.Sort == PriceAsc || c.Sort == PriceDesc
}

func (c Criteria) IsNewestBrowse() bool {
	return c.Query == "" && c.Order() == Newest && !c.PricesFirst() &&
		len(c.Types)+len(c.Platforms)+len(c.Regions)+len(c.Genres) == 0
}

type FilterOptions struct {
	Types                      []ProductType
	Platforms, Regions, Genres []Reference
}

func NormalizeSearch(raw string) (string, bool) {
	if !utf8.ValidString(raw) {
		return "", false
	}
	for _, character := range raw {
		if unicode.IsControl(character) && !unicode.IsSpace(character) {
			return "", false
		}
	}
	query := strings.Join(strings.Fields(raw), " ")
	return query, utf8.RuneCountInString(query) <= MaxSearchCharacters
}
