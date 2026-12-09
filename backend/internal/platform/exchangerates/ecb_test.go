package exchangerates

import (
	"strings"
	"testing"
)

func TestFeedRejectsInvalidRatesAndDates(t *testing.T) {
	for _, tt := range []struct{ name, old, replacement string }{
		{"zero", `rate="1.25"`, `rate="0"`},
		{"negative", `rate="1.25"`, `rate="-2"`},
		{"non-finite", `rate="1.25"`, `rate="NaN"`},
		{"invalid code", `currency="USD"`, `currency="US1"`},
		{"duplicate", `currency="USD"`, `currency="JPY"`},
		{"invalid date", "2026-12-04", "2026-11-31"},
		{"future date", "2026-12-04", "2026-12-05"},
		{"stale date", "2026-12-04", "2026-11-04"},
	} {
		t.Run(tt.name, func(t *testing.T) {
			body := strings.Replace(fixture, tt.old, tt.replacement, 1)

			_, err := parseFeed([]byte(body), fixtureTime)

			if err == nil {
				t.Fatal("invalid feed was accepted")
			}
		})
	}
}
