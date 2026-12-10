package exchangerates

import (
	"context"
	"encoding/xml"
	"errors"
	"io"
	"math"
	"net/http"
	"regexp"
	"time"
)

const (
	feedURL      = "https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml"
	maxFeedBytes = 64 * 1024
	maxFeedRates = 128
)

var (
	currencyCode = regexp.MustCompile(`^[A-Z]{3}$`)
	errFeed      = errors.New("invalid or unavailable ECB exchange rates")
	errStatus    = errors.New("unexpected ECB HTTP status")
)

type feed struct {
	Days []struct {
		Date  string `xml:"time,attr"`
		Rates []struct {
			Currency string  `xml:"currency,attr"`
			Rate     float64 `xml:"rate,attr"`
		} `xml:"Cube"`
	} `xml:"Cube>Cube"`
}

func (c *Cache) fetch(ctx context.Context) (Snapshot, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, feedURL, nil)
	if err != nil {
		return Snapshot{}, err
	}
	reply, err := c.client.Do(req)
	if err != nil {
		return Snapshot{}, err
	}
	defer reply.Body.Close()
	if reply.StatusCode != http.StatusOK {
		return Snapshot{}, errStatus
	}
	data, err := io.ReadAll(io.LimitReader(reply.Body, maxFeedBytes+1))
	if err != nil {
		return Snapshot{}, err
	}
	if len(data) > maxFeedBytes {
		return Snapshot{}, errFeed
	}
	return parseFeed(data, c.clock())
}

func parseFeed(data []byte, now time.Time) (Snapshot, error) {
	var input feed
	if xml.Unmarshal(data, &input) != nil || len(input.Days) != 1 {
		return Snapshot{}, errFeed
	}
	day := input.Days[0]
	published, err := time.Parse(time.DateOnly, day.Date)
	if err != nil || published.Format(time.DateOnly) != day.Date || published.After(now) ||
		now.Sub(published) >= maximumAge || len(day.Rates) == 0 || len(day.Rates) > maxFeedRates {
		return Snapshot{}, errFeed
	}
	rates := map[string]float64{baseCurrency: 1}
	for _, entry := range day.Rates {
		if !currencyCode.MatchString(entry.Currency) || entry.Rate <= 0 ||
			math.IsNaN(entry.Rate) || math.IsInf(entry.Rate, 0) {
			return Snapshot{}, errFeed
		}
		if _, exists := rates[entry.Currency]; exists {
			return Snapshot{}, errFeed
		}
		rates[entry.Currency] = entry.Rate
	}
	return Snapshot{BaseCurrency: baseCurrency, PublicationDate: &day.Date, Rates: rates, published: published}, nil
}
