package database

import (
	"context"
	"errors"
	"strconv"
	"time"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/config"
	"github.com/jackc/pgx/v5/pgxpool"
)

var (
	ErrInvalidConfiguration = errors.New("invalid database connection configuration")
	ErrUnavailable          = errors.New("could not connect to PostgreSQL")
)

const (
	maxConnectionLifetime       = 30 * time.Minute
	maxConnectionIdle           = 5 * time.Minute
	statementTimeoutParam       = "statement_timeout"
	lockTimeoutParam            = "lock_timeout"
	idleTransactionTimeoutParam = "idle_in_transaction_session_timeout"
	trigramSimilarityParam      = "pg_trgm.similarity_threshold"
	catalogTrigramThreshold     = "0.30"
)

func Open(ctx context.Context, settings config.Database) (*pgxpool.Pool, error) {
	options, err := poolConfig(settings)
	if err != nil {
		return nil, err
	}

	connect, cancel := context.WithTimeout(ctx, settings.ConnectTimeout)
	defer cancel()
	pool, err := pgxpool.NewWithConfig(connect, options)
	if err != nil {
		return nil, ErrUnavailable
	}
	if err := pool.Ping(connect); err != nil {
		pool.Close()
		return nil, ErrUnavailable
	}
	return pool, nil
}

func poolConfig(settings config.Database) (*pgxpool.Config, error) {
	if err := settings.Validate(true); err != nil {
		return nil, errors.Join(ErrInvalidConfiguration, err)
	}
	options, err := pgxpool.ParseConfig(settings.URL)
	if err != nil {
		return nil, ErrInvalidConfiguration
	}
	options.MaxConns = settings.MaxConns
	options.MinConns = 0 // Connections are allocated on demand.
	options.MinIdleConns = 0
	options.ConnConfig.ConnectTimeout = settings.ConnectTimeout
	options.MaxConnLifetime = maxConnectionLifetime
	options.MaxConnIdleTime = maxConnectionIdle
	timeout := strconv.FormatInt(settings.QueryTimeout.Milliseconds(), 10)
	options.ConnConfig.RuntimeParams[statementTimeoutParam] = timeout
	options.ConnConfig.RuntimeParams[lockTimeoutParam] = timeout
	options.ConnConfig.RuntimeParams[idleTransactionTimeoutParam] = timeout
	options.ConnConfig.RuntimeParams[trigramSimilarityParam] = catalogTrigramThreshold
	return options, nil
}
