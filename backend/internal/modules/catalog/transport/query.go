package transport

import (
	"net/url"
	"regexp"
	"slices"
	"strconv"
	"strings"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/catalog"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/catalog/application"
)

const (
	searchParam       = "q"
	typeParam         = "type"
	platformParam     = "platform"
	regionParam       = "region"
	genreParam        = "genre"
	minPriceParam     = "minPrice"
	maxPriceParam     = "maxPrice"
	availabilityParam = "availability"
	sortParam         = "sort"
	pageParam         = "page"
	sizeParam         = "pageSize"
	maxQueryBytes     = 4096
)

var referenceCode = regexp.MustCompile(`^[a-z0-9]+(-[a-z0-9]+)*$`)

var catalogParamLimits = map[string]int{
	typeParam: catalog.MaxFilterValues, platformParam: catalog.MaxFilterValues,
	regionParam: catalog.MaxFilterValues, genreParam: catalog.MaxFilterValues,
	searchParam: 1, minPriceParam: 1, maxPriceParam: 1, availabilityParam: 1,
	sortParam: 1, pageParam: 1, sizeParam: 1,
}

func readQuery(raw string) (url.Values, bool) {
	if len(raw) > maxQueryBytes {
		return nil, false
	}
	if raw != "" {
		for part := range strings.SplitSeq(raw, "&") {
			if part == "" {
				return nil, false
			}
		}
	}
	values, err := url.ParseQuery(raw)
	return values, err == nil
}

func readCatalog(raw string) (catalog.Criteria, int, int, bool) {
	var criteria catalog.Criteria
	values, ok := readQuery(raw)
	if !ok {
		return criteria, 0, 0, false
	}
	for key, received := range values {
		if len(received) > catalogParamLimits[key] {
			return criteria, 0, 0, false
		}
	}

	criteria.Query, ok = catalog.NormalizeSearch(values.Get(searchParam))
	if !ok || !readDimensions(values, &criteria) || !readOrdering(values, &criteria) {
		return criteria, 0, 0, false
	}
	page, pageOK := pageValue(values, pageParam, application.DefaultPage, application.MaxPage)
	size, sizeOK := pageValue(values, sizeParam, application.DefaultPageSize, application.MaxPageSize)
	return criteria, page, size, pageOK && sizeOK
}

func readDimensions(values url.Values, criteria *catalog.Criteria) bool {
	types := catalog.ProductTypes()
	for _, value := range unique(values[typeParam]) {
		if !slices.Contains(types, catalog.ProductType(value)) {
			return false
		}
		criteria.Types = append(criteria.Types, catalog.ProductType(value))
	}
	for key, destination := range map[string]*[]string{
		platformParam: &criteria.Platforms, regionParam: &criteria.Regions, genreParam: &criteria.Genres,
	} {
		for _, value := range values[key] {
			if len(value) > catalog.MaxReferenceLength || !referenceCode.MatchString(value) {
				return false
			}
		}
		*destination = unique(values[key])
	}
	return true
}

func readOrdering(values url.Values, criteria *catalog.Criteria) bool {
	criteria.Sort = catalog.Sort(values.Get(sortParam))
	if values.Has(sortParam) && !slices.Contains([]catalog.Sort{
		catalog.Relevance, catalog.Newest, catalog.NameAsc, catalog.NameDesc, catalog.PriceAsc, catalog.PriceDesc,
	}, criteria.Sort) {
		return false
	}
	criteria.Availability = catalog.Availability(values.Get(availabilityParam))
	if values.Has(availabilityParam) && !slices.Contains([]catalog.Availability{catalog.All, catalog.InStock, catalog.SoldOut}, criteria.Availability) {
		return false
	}
	var minOK, maxOK bool
	criteria.MinPrice, minOK = optionalNumber(values, minPriceParam, catalog.MaxMoneyMinor)
	criteria.MaxPrice, maxOK = optionalNumber(values, maxPriceParam, catalog.MaxMoneyMinor)
	return minOK && maxOK && (criteria.MinPrice == nil || criteria.MaxPrice == nil || *criteria.MinPrice <= *criteria.MaxPrice)
}

func unique(values []string) []string {
	slices.Sort(values)
	return slices.Compact(values)
}

func optionalNumber(values url.Values, key string, maximum int64) (*int64, bool) {
	if !values.Has(key) {
		return nil, true
	}
	raw := values.Get(key)
	value, err := strconv.ParseInt(raw, 10, 64)
	return &value, err == nil && strings.Trim(raw, "0123456789") == "" && value >= 0 && value <= maximum
}

func pageValue(values url.Values, key string, fallback, maximum int) (int, bool) {
	value, ok := optionalNumber(values, key, int64(maximum))
	if value == nil {
		return fallback, ok
	}
	return int(*value), ok && *value >= 1
}
