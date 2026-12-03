package config

import (
	"log/slog"
	"strings"
	"testing"
)

func TestLoadUsesDefaultsAndValidOverrides(t *testing.T) {
	tests := []struct {
		name string
		env  map[string]string
		want Settings
	}{
		{name: "defaults", want: Settings{HTTPAddr: "127.0.0.1:8080", LogLevel: slog.LevelInfo}},
		{
			name: "overrides",
			env:  map[string]string{"HTTP_ADDR": "[::1]:8090", "LOG_LEVEL": "debug"},
			want: Settings{HTTPAddr: "[::1]:8090", LogLevel: slog.LevelDebug},
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			lookup := func(key string) (string, bool) {
				value, exists := tt.env[key]
				return value, exists
			}

			got, err := load(lookup)

			if err != nil {
				t.Fatal(err)
			}
			if got != tt.want {
				t.Errorf("settings = %+v, want %+v", got, tt.want)
			}
		})
	}
}

func TestLoadRejectsInvalidSettings(t *testing.T) {
	tests := []struct{ name, key, value string }{
		{"empty address", "HTTP_ADDR", ""},
		{"missing port", "HTTP_ADDR", "localhost"},
		{"port out of range", "HTTP_ADDR", "localhost:65536"},
		{"ephemeral port", "HTTP_ADDR", "localhost:0"},
		{"invalid log level", "LOG_LEVEL", "verbose-without-a-level"},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			lookup := func(key string) (string, bool) {
				if key == tt.key {
					return tt.value, true
				}
				return "", false
			}

			_, err := load(lookup)

			if err == nil || !strings.Contains(err.Error(), tt.key) {
				t.Errorf("error = %v, want invalid setting named %s", err, tt.key)
			}
		})
	}
}
