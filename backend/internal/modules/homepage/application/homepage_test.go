package application

import (
	"context"
	"errors"
	"io"
	"log/slog"
	"testing"
	"time"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/catalog"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/homepage"
)

type source struct {
	configs []homepage.Config
	failure error
}

func (s source) Sections(context.Context, int32) ([]homepage.Config, error) {
	return s.configs, s.failure
}
func (source) Banners(context.Context, string, time.Time, int32) ([]homepage.Banner, error) {
	return nil, nil
}

type collections struct {
	limit             int32
	deals             func(context.Context) error
	newArrivalsCalled bool
}

func (c *collections) BestSellers(_ context.Context, limit int32) ([]catalog.ProductSummary, error) {
	c.limit = limit
	return []catalog.ProductSummary{{ID: "successful-variant"}}, nil
}
func (c *collections) Deals(ctx context.Context, _ int32) ([]catalog.ProductSummary, error) {
	if c.deals != nil {
		return nil, c.deals(ctx)
	}
	return nil, errors.New("private provider failure")
}
func (c *collections) NewArrivals(context.Context, int32) ([]catalog.ProductSummary, error) {
	c.newArrivalsCalled = true
	return nil, nil
}

func TestHomepagePreservesOrderAndSeparatesFailedAndEmptyProviders(t *testing.T) {
	now := time.Date(2026, 12, 4, 0, 0, 0, 0, time.UTC)
	productReads := &collections{}
	service := New(source{configs: []homepage.Config{
		{ID: "deals", Type: homepage.Deals, Limit: 3},
		{ID: "hero", Type: homepage.Hero, Limit: 1},
		{ID: "popular", Type: homepage.BestSellers, Limit: 2},
		{ID: "new", Type: homepage.NewArrivals, Limit: 3},
	}}, productReads, func() time.Time { return now }, slog.New(slog.NewTextHandler(io.Discard, nil)), time.Second)

	sections, err := service.List(t.Context())

	if err != nil || len(sections) != 4 {
		t.Fatalf("unexpected sections: %v", err)
	}
	if sections[0].ID != "deals" || sections[0].Status != homepage.Unavailable ||
		sections[1].ID != "hero" || sections[1].Status != homepage.Ready || len(sections[1].Banners) != 0 ||
		sections[2].ID != "popular" || len(sections[2].Products) != 1 || sections[3].Status != homepage.Ready {
		t.Fatalf("unexpected sections: %+v", sections)
	}
	if productReads.limit != 2 {
		t.Fatal("incorrect best sellers limit")
	}
}

func TestHomepageConfigurationFailureIsEndpointError(t *testing.T) {
	for _, content := range []source{
		{failure: errors.New("private database failure")},
		{configs: []homepage.Config{{Type: homepage.Hero, Limit: 49}}},
		{configs: []homepage.Config{{Type: "UNRECOGNIZED", Limit: 1}}},
	} {
		service := New(content, nil, time.Now, slog.New(slog.NewTextHandler(io.Discard, nil)), time.Second)
		if _, err := service.List(t.Context()); !errors.Is(err, ErrConfiguration) {
			t.Fatalf("error = %v", err)
		}
	}
}

func TestHomepageTimeoutAndCancellationPreserveCompletedSections(t *testing.T) {
	for _, callerCancels := range []bool{false, true} {
		name := "provider timeout"
		if callerCancels {
			name = "caller cancellation"
		}
		t.Run(name, func(t *testing.T) {
			ctx, cancel := context.WithCancel(t.Context())
			defer cancel()
			wantError := context.DeadlineExceeded
			if callerCancels {
				wantError = context.Canceled
			}
			reads := &collections{deals: func(providerCtx context.Context) error {
				if _, ok := providerCtx.Deadline(); !ok {
					t.Fatal("provider context has no deadline")
				}
				if callerCancels {
					cancel()
				}
				<-providerCtx.Done()
				if err := providerCtx.Err(); !errors.Is(err, wantError) {
					t.Fatalf("provider context error = %v, want %v", err, wantError)
				}
				return providerCtx.Err()
			}}
			service := New(source{configs: []homepage.Config{
				{ID: "best", Type: homepage.BestSellers, Limit: 1},
				{ID: "deals", Type: homepage.Deals, Limit: 1},
				{ID: "new", Type: homepage.NewArrivals, Limit: 1},
			}}, reads, time.Now, slog.New(slog.NewTextHandler(io.Discard, nil)), 25*time.Millisecond)

			sections, err := service.List(ctx)

			if err != nil || len(sections) != 3 {
				t.Fatalf("expected partial response, got %v", err)
			}
			if sections[0].Status != homepage.Ready || len(sections[0].Products) != 1 ||
				sections[1].Status != homepage.Unavailable || len(sections[1].Products) != 0 {
				t.Fatal("completed data or unavailable marker was lost")
			}
			if reads.newArrivalsCalled == callerCancels ||
				(sections[2].Status == homepage.Unavailable) != callerCancels {
				t.Fatal("later provider did not respect the remaining caller budget")
			}
		})
	}
}
