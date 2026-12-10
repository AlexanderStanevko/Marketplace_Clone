package config

import (
	"fmt"
	"net/url"
	"strconv"
	"strings"
	"time"
)

const (
	databaseURLEnv         = "DATABASE_URL"
	databaseConnectEnv     = "DATABASE_CONNECT_TIMEOUT"
	databaseQueryEnv       = "DATABASE_QUERY_TIMEOUT"
	databaseMaxConnsEnv    = "DATABASE_MAX_CONNS"
	defaultConnectTimeout  = 5 * time.Second
	defaultQueryTimeout    = 3 * time.Second
	defaultMaxConns        = 8
	maxDatabaseURLBytes    = 4096
	minDatabaseTimeout     = 100 * time.Millisecond
	maxDatabaseTimeout     = 60 * time.Second
	maxDatabaseConnections = 64
)

type Database struct {
	URL                string
	ConnectTimeout     time.Duration
	QueryTimeout       time.Duration
	MaxConns           int32
	RequireVerifiedTLS bool
}

func loadDatabase(lookup func(string) (string, bool), production bool) (Database, error) {
	raw, present := lookup(databaseURLEnv)
	database := Database{
		URL: raw, ConnectTimeout: defaultConnectTimeout, QueryTimeout: defaultQueryTimeout, MaxConns: defaultMaxConns,
		RequireVerifiedTLS: production,
	}
	var err error
	database.ConnectTimeout, err = databaseTimeout(lookup, databaseConnectEnv, database.ConnectTimeout)
	if err != nil {
		return Database{}, err
	}
	database.QueryTimeout, err = databaseTimeout(lookup, databaseQueryEnv, database.QueryTimeout)
	if err != nil {
		return Database{}, err
	}
	if raw, present := lookup(databaseMaxConnsEnv); present {
		limit, err := strconv.ParseInt(raw, 10, 32)
		if err != nil {
			return Database{}, fmt.Errorf("%s must be an integer between 1 and %d", databaseMaxConnsEnv, maxDatabaseConnections)
		}
		database.MaxConns = int32(limit)
	}
	if err := database.Validate(present); err != nil {
		return Database{}, err
	}
	return database, nil
}

// Configured distinguishes an intentional shell configuration from a database connection.
func (d Database) Configured() bool { return d.URL != "" }

// Validate also protects callers that construct database settings directly.
func (d Database) Validate(required bool) error {
	if (required || d.RequireVerifiedTLS || d.Configured()) && !validDatabaseURL(d.URL) {
		return fmt.Errorf("%s must be a PostgreSQL URL with a host and database name", databaseURLEnv)
	}
	if d.RequireVerifiedTLS {
		parsed, _ := url.Parse(d.URL)
		params, err := url.ParseQuery(parsed.RawQuery)
		if modes := params["sslmode"]; err != nil || len(modes) != 1 || modes[0] != "verify-full" {
			return fmt.Errorf("%s requires sslmode=verify-full in production app mode", databaseURLEnv)
		}
	}
	for _, option := range []struct {
		name  string
		value time.Duration
	}{{databaseConnectEnv, d.ConnectTimeout}, {databaseQueryEnv, d.QueryTimeout}} {
		if option.value < minDatabaseTimeout || option.value > maxDatabaseTimeout {
			return timeoutError(option.name)
		}
	}
	if d.MaxConns < 1 || d.MaxConns > maxDatabaseConnections {
		return fmt.Errorf("%s must be an integer between 1 and %d", databaseMaxConnsEnv, maxDatabaseConnections)
	}
	return nil
}

func validDatabaseURL(raw string) bool {
	if len(raw) > maxDatabaseURLBytes {
		return false
	}
	parsed, err := url.Parse(raw)
	if err != nil || (parsed.Scheme != "postgres" && parsed.Scheme != "postgresql") ||
		parsed.Hostname() == "" || parsed.Fragment != "" {
		return false
	}
	name := strings.TrimPrefix(parsed.Path, "/")
	return name != "" && !strings.ContainsAny(name, "/\x00")
}

func databaseTimeout(lookup func(string) (string, bool), name string, fallback time.Duration) (time.Duration, error) {
	raw, present := lookup(name)
	if !present {
		return fallback, nil
	}
	duration, err := time.ParseDuration(raw)
	if err != nil {
		return 0, timeoutError(name)
	}
	return duration, nil
}

func timeoutError(name string) error {
	return fmt.Errorf("%s must be a duration between %s and %s", name, minDatabaseTimeout, maxDatabaseTimeout)
}
