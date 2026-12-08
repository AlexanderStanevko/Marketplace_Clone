package transport

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/cart"
)

const probeOffer = "abcd0000-0000-4000-8000-000000000001"

func TestCartRequestRejectsAmbiguousInput(t *testing.T) {
	for _, input := range []string{
		`{"offerId":"` + probeOffer + `","quantity":1,"quantity":2}`,
		`{"offerId":"` + probeOffer + `","quantity":1,"quanti\u0074y":2}`,
		`{"offerId":"` + probeOffer + `","Quantity":1}`,
		`{"offerId":"` + probeOffer + `","quantity":1.0}`,
		`{"offerId":"` + probeOffer + `","quantity":null}`,
		`{"offerId":"` + probeOffer + `","quantity":11}`,
		`{"offerId":"bad","quantity":1}`,
		`{"offerId":"` + probeOffer + `","quantity":1}{}`,
	} {
		if _, ok := parseItem([]byte(input), ""); ok {
			t.Errorf("accepted %q", input)
		}
	}
	one := `{"offerId":"` + probeOffer + `","quantity":1}`
	upper := `{"offerId":"` + strings.ToUpper(probeOffer) + `","quantity":1}`
	if _, ok := parseList([]byte(`{"items":[` + one + "," + upper + `]}`)); ok {
		t.Fatal("duplicate UUIDs with different casing were accepted")
	}
}

func TestCartAddRequiresExactlyOneKeyAndBoundedBody(t *testing.T) {
	for _, tt := range []struct {
		name string
		keys []string
		body string
		ok   bool
	}{
		{"valid", []string{probeOffer}, `{"offerId":"` + probeOffer + `","quantity":1}`, true},
		{"missing key", nil, `{"offerId":"` + probeOffer + `","quantity":1}`, false},
		{"duplicate key", []string{probeOffer, probeOffer}, `{"offerId":"` + probeOffer + `","quantity":1}`, false},
		{"oversized", []string{probeOffer}, strings.Repeat(" ", maxBody+1), false},
	} {
		t.Run(tt.name, func(t *testing.T) {
			r := httptest.NewRequest(http.MethodPost, itemsPath, strings.NewReader(tt.body))
			r.Header.Set("Content-Type", "application/json")
			for _, key := range tt.keys {
				r.Header.Add(idempotencyHeader, key)
			}
			_, ok := parseMutation(httptest.NewRecorder(), r, cart.Add)
			if ok != tt.ok {
				t.Fatalf("valid=%t, want %t", ok, tt.ok)
			}
		})
	}
}
