package database

import (
	"net/http"
	"testing"
)

func TestDecodeReplayRequiresCompletedVersionedOutcome(t *testing.T) {
	status := int32(http.StatusOK)
	for _, tt := range []struct {
		name, payload string
		status        *int32
		valid         bool
	}{
		{"valid", `{"format":1,"outcome":"recorded"}`, &status, true},
		{"missing status", `{"format":1,"outcome":"recorded"}`, nil, false},
		{"missing outcome", `{"format":1}`, &status, false},
		{"null outcome", `{"format":1,"outcome":null}`, &status, false},
		{"unsupported version", `{"format":2,"outcome":"recorded"}`, &status, false},
		{"wrong outcome type", `{"format":1,"outcome":{}}`, &status, false},
	} {
		t.Run(tt.name, func(t *testing.T) {
			outcome, err := decodeReplay[string](tt.status, []byte(tt.payload))
			if tt.valid {
				if err != nil || outcome == nil || *outcome != "recorded" {
					t.Fatal("expected the stored outcome")
				}
			} else if err == nil || outcome != nil {
				t.Fatal("accepted an invalid replay record")
			}
		})
	}
}
