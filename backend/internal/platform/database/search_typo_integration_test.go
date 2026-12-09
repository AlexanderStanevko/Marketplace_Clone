//go:build integration

package database_test

import (
	"reflect"
	"slices"
	"testing"
	"time"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/catalog"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/catalog/application"
	adapter "github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/catalog/infrastructure"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/database/dbgen"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/tooling/dbverify"
)

func TestCatalogWordTyposMatchAcrossResultsAndSuggestions(t *testing.T) {
	runtime := openIntegrationPool(t, dbverify.TestRuntimeURLEnv, 3*time.Second, 1)
	service := application.New(adapter.New(dbgen.New(runtime)))
	harbor := []string{"neon-harbor", "neon-harbor-expansion"}
	for _, check := range []struct {
		query string
		items []string
		count int
	}{
		{"Neon Harbor", harbor, 10},
		{"neon harbor", harbor, 10},
		{"har", harbor, 10},
		{"harbor", harbor, 10},
		{"harbo", harbor, 10},
		{"harbr", harbor, 10},
		{"hrbr", harbor, 10},
		{"harbur", harbor, 10},
		{"harborr", harbor, 10},
		{"habror", harbor, 10},
		{"neon harbr", harbor, 10},
		{"neon harbur", harbor, 10},
		{"Cloud Atlass", []string{"cloud-atlas-pass"}, 3},
		{"canavs workshp", []string{"canvas-workshop"}, 3},
		{"orbt store credti", []string{"orbit-store-credit"}, 4},
		{"xyzqwe", nil, 0},
		{"qjzx", nil, 0},
		{"neon xyzqwe", nil, 0},
		{"neon workshop", nil, 0},
		{"hbr", nil, 0},
		{"har%bor", nil, 0},
	} {
		t.Run(check.query, func(t *testing.T) {
			page := searchPage(t, service, catalog.Criteria{Query: check.query}, 1, 48)
			suggestions, err := service.Suggestions(t.Context(), check.query)
			if err != nil {
				t.Fatal(err)
			}
			if len(page.Items) != check.count {
				t.Fatalf("found %d variants, want %d", len(page.Items), check.count)
			}
			if !reflect.DeepEqual(suggestions, page.Items[:min(len(page.Items), catalog.SuggestionLimit)]) {
				t.Fatal("autocomplete and catalog returned different ranked variants")
			}
			seen := map[string]bool{}
			for _, item := range page.Items {
				if seen[item.Slug] || !slices.Contains(check.items, item.CatalogItemSlug) {
					t.Fatalf("duplicate or unrelated variant %q", item.Slug)
				}
				seen[item.Slug] = true
			}
		})
	}

	browse := searchPage(t, service, catalog.Criteria{}, 1, 48)
	normalized, ok := catalog.NormalizeSearch(" \t\n ")
	blank := searchPage(t, service, catalog.Criteria{Query: normalized}, 1, 48)
	if !ok || !reflect.DeepEqual(browse, blank) {
		t.Fatal("whitespace changed default browsing")
	}
}

func TestCatalogSearchRanksWordsBeforeFuzzyAndPreservesExplicitSort(t *testing.T) {
	tx := isolatedTransaction(t, testDatabase(t, 3*time.Second))
	service := application.New(adapter.New(dbgen.New(tx)))
	_, err := tx.Exec(t.Context(), `
		UPDATE products SET name = match.name FROM (VALUES
			('neon-harbor-steam-global', 'Froster'),
			('neon-harbor-console-europe', 'The Froster'),
			('neon-harbor-expansion-steam-global', 'Frosterly'),
			('neon-harbor-steam-europe', 'Defroster'),
			('orbit-eur-10-global', 'Frostar'),
			('orbit-usd-50-north-america', 'Forster')
		) AS match(slug, name) WHERE products.slug = match.slug`)
	if err != nil {
		t.Fatal(err)
	}
	names := func(page application.Page) []string {
		result := make([]string, 0, len(page.Items))
		for _, item := range page.Items {
			result = append(result, item.Name)
		}
		return result
	}
	criteria := catalog.Criteria{Query: "froster"}
	expected := []string{"Froster", "The Froster", "Frosterly", "Defroster", "Frostar", "Forster"}
	if actual := names(searchPage(t, service, criteria, 1, 48)); !slices.Equal(actual, expected) {
		t.Fatalf("relevance returned %v, want %v", actual, expected)
	}
	criteria.Sort = catalog.NameAsc
	slices.Sort(expected)
	first, second := searchPage(t, service, criteria, 1, 3), searchPage(t, service, criteria, 2, 3)
	if !first.HasNext || second.HasNext || !slices.Equal(append(names(first), names(second)...), expected) {
		t.Fatal("explicit name sort did not govern both pages of typo-tolerant results")
	}
}
