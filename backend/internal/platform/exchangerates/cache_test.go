package exchangerates

import (
	"errors"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"
)

const fixture = `<gesmes:Envelope xmlns:gesmes="urn:gesmes"><Cube><Cube time="2026-12-04">
	<Cube currency="USD" rate="1.25"/><Cube currency="JPY" rate="180.5"/>
</Cube></Cube></gesmes:Envelope>`

var fixtureTime = time.Date(2026, 12, 4, 18, 0, 0, 0, time.UTC)

type transportFunc func(*http.Request) (*http.Response, error)

func (fn transportFunc) RoundTrip(req *http.Request) (*http.Response, error) { return fn(req) }

func feedResponse(body string) *http.Response {
	return &http.Response{StatusCode: http.StatusOK, Body: io.NopCloser(strings.NewReader(body))}
}

func TestCacheRetainsVerifiedRatesDuringProviderFailure(t *testing.T) {
	now := fixtureTime
	cache := New(slog.New(slog.DiscardHandler))
	cache.clock = func() time.Time { return now }
	requests := 0
	cache.client.Transport = transportFunc(func(req *http.Request) (*http.Response, error) {
		requests++
		if req.URL.String() != feedURL || req.Method != http.MethodGet {
			return nil, errors.New("wrong feed destination")
		}
		if requests == 1 {
			return feedResponse(fixture), nil
		}
		return nil, errors.New("provider outage")
	})

	cache.refresh(t.Context())
	valid := cache.snapshot()
	now = now.Add(time.Hour)
	cache.refresh(t.Context())
	cached := cache.snapshot()
	if requests != 2 || valid.PublicationDate == nil || cached.PublicationDate == nil ||
		*cached.PublicationDate != *valid.PublicationDate || cached.Rates["JPY"] != 180.5 {
		t.Fatal("refresh failure should preserve the last verified snapshot")
	}

	now = now.Add(maximumAge)
	fallback := cache.snapshot()
	if fallback.BaseCurrency != "EUR" || fallback.PublicationDate != nil || len(fallback.Rates) != 1 || fallback.Rates["EUR"] != 1 {
		t.Fatal("expired rates should fall back to EUR")
	}
}

func TestConcurrentRequestsServeCacheWithoutFetching(t *testing.T) {
	cache := New(slog.New(slog.DiscardHandler))
	cache.clock = func() time.Time { return fixtureTime }
	var requests atomic.Int32
	cache.client.Transport = transportFunc(func(*http.Request) (*http.Response, error) {
		requests.Add(1)
		return feedResponse(fixture), nil
	})
	mux := http.NewServeMux()
	cache.Routes(mux)
	checkResponses := func(want string) {
		var group sync.WaitGroup
		for range 8 {
			group.Go(func() {
				reply := httptest.NewRecorder()
				mux.ServeHTTP(reply, httptest.NewRequest(http.MethodGet, path, nil))
				if reply.Code != http.StatusOK || !strings.Contains(reply.Body.String(), want) {
					t.Error("unexpected exchange rate response")
				}
			})
		}
		group.Wait()
	}

	checkResponses(`"publicationDate":null,"rates":{"EUR":1}`)
	if requests.Load() != 0 {
		t.Fatal("a cold cache request triggered a provider fetch")
	}
	cache.refresh(t.Context())
	checkResponses(`"USD":1.25`)
	if requests.Load() != 1 {
		t.Fatal("a cached request triggered a provider fetch")
	}
}

func TestExchangeRateRouteFallsBackOnTimeout(t *testing.T) {
	cache := New(slog.New(slog.DiscardHandler))
	cache.client.Timeout = 10 * time.Millisecond
	cache.client.Transport = transportFunc(func(req *http.Request) (*http.Response, error) {
		<-req.Context().Done()
		return nil, req.Context().Err()
	})
	mux := http.NewServeMux()
	cache.Routes(mux)
	reply := httptest.NewRecorder()

	cache.refresh(t.Context())
	mux.ServeHTTP(reply, httptest.NewRequest(http.MethodGet, path, nil))

	if reply.Code != http.StatusOK || !strings.Contains(reply.Body.String(), `"publicationDate":null,"rates":{"EUR":1}`) {
		t.Fatal("provider timeout should leave the endpoint available with EUR")
	}
	if snap := cache.snapshot(); snap.PublicationDate != nil {
		t.Fatal("timeout should not create a publication date")
	}
	invalid := httptest.NewRecorder()
	mux.ServeHTTP(invalid, httptest.NewRequest(http.MethodGet, path+"?source=other", nil))
	if invalid.Code != http.StatusBadRequest {
		t.Fatal("unexpected query parameters must be rejected")
	}
}
