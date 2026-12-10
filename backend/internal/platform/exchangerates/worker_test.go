package exchangerates

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync/atomic"
	"testing"
	"testing/synctest"
	"time"
)

func TestRefreshWorkerStartsImmediatelyAndRunsOnEachInterval(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		const interval = 30 * time.Minute
		cache := New(slog.New(slog.DiscardHandler))
		cache.clock = func() time.Time { return fixtureTime }
		var requests atomic.Int32
		cache.client.Transport = transportFunc(func(*http.Request) (*http.Response, error) {
			switch requests.Add(1) {
			case 1:
				return feedResponse(fixture), nil
			case 2:
				return nil, errors.New("provider outage")
			default:
				return feedResponse(strings.Replace(fixture, "1.25", "1.50", 1)), nil
			}
		})
		stop, done := startTestWorker(t, cache, interval)
		defer func() { stop(); <-done }()

		synctest.Wait()
		if requests.Load() != 1 || cache.snapshot().Rates["USD"] != 1.25 {
			t.Fatal("the initial refresh did not run before the first tick")
		}
		time.Sleep(interval - time.Second)
		if requests.Load() != 1 {
			t.Fatal("the worker refreshed before its configured interval")
		}
		time.Sleep(time.Second)
		synctest.Wait()
		if requests.Load() != 2 || cache.snapshot().Rates["USD"] != 1.25 {
			t.Fatal("a failed refresh should leave the last snapshot available")
		}
		time.Sleep(interval)
		synctest.Wait()
		if requests.Load() != 3 || cache.snapshot().Rates["USD"] != 1.50 {
			t.Fatal("the next tick should update the snapshot after recovery")
		}
	})
}

func TestRefreshWorkerSerializesRefreshesAndCancelsInFlightFetch(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		const interval = time.Minute
		cache := New(slog.New(slog.DiscardHandler))
		cache.client.Timeout = 0 // Let the test hold the request across several ticks.
		var requests atomic.Int32
		fetchCanceled := make(chan struct{})
		cache.client.Transport = transportFunc(func(req *http.Request) (*http.Response, error) {
			if requests.Add(1) != 1 {
				return nil, errors.New("overlapping refresh")
			}
			<-req.Context().Done()
			close(fetchCanceled)
			return nil, req.Context().Err()
		})
		stop, done := startTestWorker(t, cache, interval)
		defer func() { stop(); <-done }()
		synctest.Wait()

		mux := http.NewServeMux()
		cache.Routes(mux)
		reply := httptest.NewRecorder()
		mux.ServeHTTP(reply, httptest.NewRequest(http.MethodGet, path, nil))
		if reply.Code != http.StatusOK || !strings.Contains(reply.Body.String(), `"rates":{"EUR":1}`) {
			t.Fatal("a request during the initial refresh should immediately receive EUR")
		}
		time.Sleep(3 * interval)
		synctest.Wait()
		if requests.Load() != 1 {
			t.Fatal("ticks or route requests overlapped the in-flight provider call")
		}
		stop()
		<-done
		select {
		case <-fetchCanceled:
		default:
			t.Fatal("the active provider call did not receive shutdown cancellation")
		}
	})
}

func startTestWorker(t *testing.T, cache *Cache, interval time.Duration) (context.CancelFunc, <-chan struct{}) {
	t.Helper()
	ctx, cancel := context.WithCancel(t.Context())
	done := make(chan struct{})
	go func() {
		defer close(done)
		cache.Run(ctx, interval)
	}()
	return cancel, done
}
