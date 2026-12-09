package infrastructure

import (
	"testing"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/database/dbgen"
)

func TestMapSummaryOmitsUnsafeCoverAndAlt(t *testing.T) {
	alt := "Cover description"
	row := dbgen.CatalogPricedSummary{ImageURL: "https://example.invalid/cover.png", AltText: &alt}

	got := mapSummary(row, 0)

	if got.ImagePath != "" || got.ImageAlt != nil {
		t.Fatal("unsafe cover or detached alt text was exposed")
	}
}
