package exchangerates

import (
	"context"
	"errors"
	"log/slog"
	"net"
	"time"
)

const failureLogInterval = 6 * time.Hour

func (c *Cache) logRefreshFailure(ctx context.Context, err error) {
	now := c.clock()
	if !c.lastFailureLog.IsZero() && now.Sub(c.lastFailureLog) < failureLogInterval {
		return
	}
	c.lastFailureLog = now
	fields := snapshotDetails(c.lastSnapshot(), now)
	fields = append(fields, slog.String("category", refreshFailureCategory(err)))
	c.logger.LogAttrs(ctx, slog.LevelWarn, "ECB exchange rate refresh failed", fields...)
}

func refreshFailureCategory(err error) string {
	var networkError net.Error
	switch {
	case errors.Is(err, errFeed):
		return "invalid_response"
	case errors.Is(err, errStatus):
		return "http_status"
	case errors.Is(err, context.DeadlineExceeded), errors.As(err, &networkError) && networkError.Timeout():
		return "timeout"
	default:
		return "transport"
	}
}

func snapshotDetails(snapshot Snapshot, now time.Time) []slog.Attr {
	hasSnapshot := snapshot.PublicationDate != nil
	fields := []slog.Attr{
		slog.Bool("has_snapshot", hasSnapshot),
		slog.Bool("snapshot_usable", snapshot.usable(now).PublicationDate != nil),
	}
	if hasSnapshot {
		fields = append(fields, slog.Int64("snapshot_age_seconds", int64(now.Sub(snapshot.published)/time.Second)))
	}
	return fields
}
