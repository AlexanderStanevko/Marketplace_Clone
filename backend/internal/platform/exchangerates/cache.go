package exchangerates

import (
	"context"
	"log/slog"
	"net/http"
	"sync"
	"time"
)

const (
	baseCurrency = "EUR"
	maximumAge   = 7 * 24 * time.Hour
	fetchTimeout = 3 * time.Second
)

type Snapshot struct {
	BaseCurrency    string             `json:"baseCurrency"`
	PublicationDate *string            `json:"publicationDate"`
	Rates           map[string]float64 `json:"rates"`
	published       time.Time
}

type Cache struct {
	client *http.Client
	clock  func() time.Time
	logger *slog.Logger
	// Only the refresh worker updates outage logging state.
	lastFailureLog time.Time
	mu             sync.RWMutex
	last           Snapshot
}

func New(logger *slog.Logger) *Cache {
	return &Cache{
		client: &http.Client{Timeout: fetchTimeout, CheckRedirect: func(*http.Request, []*http.Request) error {
			return http.ErrUseLastResponse
		}},
		clock:  time.Now,
		logger: logger,
	}
}

// Run is called by the server's single refresh goroutine.
func (c *Cache) Run(ctx context.Context, interval time.Duration) {
	ticker := time.NewTicker(interval)
	defer ticker.Stop()
	for ctx.Err() == nil {
		c.refresh(ctx)
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
		}
	}
}

func (c *Cache) refresh(ctx context.Context) {
	snapshot, err := c.fetch(ctx)
	if err != nil {
		if ctx.Err() == nil {
			c.logRefreshFailure(ctx, err)
		}
		return
	}

	c.mu.Lock()
	if !snapshot.published.Before(c.last.published) {
		c.last = snapshot
	}
	last := c.last
	c.mu.Unlock()
	if !c.lastFailureLog.IsZero() {
		c.logger.LogAttrs(ctx, slog.LevelInfo, "ECB exchange rate refresh recovered", snapshotDetails(last, c.clock())...)
		c.lastFailureLog = time.Time{}
	}
}

func (c *Cache) snapshot() Snapshot {
	return c.lastSnapshot().usable(c.clock())
}

func (c *Cache) lastSnapshot() Snapshot {
	c.mu.RLock()
	defer c.mu.RUnlock()
	return c.last
}

func (s Snapshot) usable(now time.Time) Snapshot {
	if s.PublicationDate == nil || now.Sub(s.published) >= maximumAge {
		return Snapshot{BaseCurrency: baseCurrency, Rates: map[string]float64{baseCurrency: 1}}
	}
	return s
}
