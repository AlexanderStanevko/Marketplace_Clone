package database_test

import (
	"errors"
	"fmt"
	"net"
	"strings"
	"testing"
	"time"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/config"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/database"
)

func TestOpenReportsUnreachableDatabaseWithoutLoggingURL(t *testing.T) {
	listener, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	defer listener.Close()
	settings := config.Database{
		URL:            fmt.Sprintf("postgres://fixture:synthetic-marker@%s/test?sslmode=disable", listener.Addr()),
		ConnectTimeout: 200 * time.Millisecond,
		QueryTimeout:   time.Second,
		MaxConns:       2,
	}

	started := time.Now()
	pool, err := database.Open(t.Context(), settings)

	if pool != nil {
		pool.Close()
		t.Fatal("returned a pool for an unavailable database")
	}
	if !errors.Is(err, database.ErrUnavailable) || strings.Contains(err.Error(), "synthetic-marker") {
		t.Error("expected a safe connectivity failure")
	}
	if time.Since(started) > 3*time.Second {
		t.Error("connect did not respect the configured timeout")
	}
}
