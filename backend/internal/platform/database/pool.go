package database

import (
	"context"
	"errors"
	"log/slog"
	"strconv"
	"time"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/config"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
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
	sessionSettingsSQL          = `SELECT set_config($1, $2, false), set_config($3, $2, false),
		set_config($4, $2, false), set_config($5, $6, false)`
)

const (
	stageConfiguration   = "configuration"
	stageConnect         = "connect"
	stageSessionSettings = "session_settings"
	stagePing            = "ping"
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
		return nil, newStartupError(ErrUnavailable, stageConnect, err)
	}
	conn, err := pool.Acquire(connect)
	if err != nil {
		pool.Close()
		var failure *startupError
		if errors.As(err, &failure) {
			return nil, failure
		}
		return nil, newStartupError(ErrUnavailable, stageConnect, err)
	}
	err = conn.Ping(connect)
	conn.Release()
	if err != nil {
		pool.Close()
		return nil, newStartupError(ErrUnavailable, stagePing, err)
	}
	return pool, nil
}

func poolConfig(settings config.Database) (*pgxpool.Config, error) {
	if err := settings.Validate(true); err != nil {
		return nil, newStartupError(ErrInvalidConfiguration, stageConfiguration, err)
	}
	options, err := pgxpool.ParseConfig(settings.URL)
	if err != nil || settings.RequireVerifiedTLS && !verifiesPoolHosts(options.ConnConfig) {
		return nil, newStartupError(ErrInvalidConfiguration, stageConfiguration, err)
	}
	options.MaxConns = settings.MaxConns
	options.MinConns = 0 // Connections are allocated on demand.
	options.MinIdleConns = 0
	options.ConnConfig.ConnectTimeout = settings.ConnectTimeout
	options.MaxConnLifetime = maxConnectionLifetime
	options.MaxConnIdleTime = maxConnectionIdle
	// The application owns these settings even if the connection URL supplies them.
	for _, name := range []string{statementTimeoutParam, lockTimeoutParam, idleTransactionTimeoutParam, trigramSimilarityParam} {
		delete(options.ConnConfig.RuntimeParams, name)
	}
	timeoutMillis := strconv.FormatInt(settings.QueryTimeout.Milliseconds(), 10)
	options.AfterConnect = func(ctx context.Context, conn *pgx.Conn) error {
		// Pool constructors can outlive Acquire. Bound the initialization query separately.
		ctx, cancel := context.WithTimeout(ctx, settings.QueryTimeout)
		defer cancel()
		_, err := conn.Exec(ctx, sessionSettingsSQL, pgx.QueryExecModeExec, statementTimeoutParam, timeoutMillis,
			lockTimeoutParam, idleTransactionTimeoutParam, trigramSimilarityParam, catalogTrigramThreshold)
		if err != nil {
			return newStartupError(ErrUnavailable, stageSessionSettings, err)
		}
		return nil
	}
	return options, nil
}

type startupError struct {
	kind     error
	stage    string
	sqlState string
}

func newStartupError(kind error, stage string, cause error) *startupError {
	failure := &startupError{kind: kind, stage: stage}
	var postgres *pgconn.PgError
	if errors.As(cause, &postgres) && validSQLState(postgres.Code) {
		failure.sqlState = postgres.Code
	}
	return failure
}

func (e *startupError) Error() string { return e.kind.Error() }
func (e *startupError) Unwrap() error { return e.kind }

func (e *startupError) LogValue() slog.Value {
	category := "database_unavailable"
	if e.kind == ErrInvalidConfiguration {
		category = "invalid_configuration"
	}
	attributes := []slog.Attr{slog.String("category", category), slog.String("stage", e.stage)}
	if e.sqlState != "" {
		attributes = append(attributes, slog.String("sqlstate", e.sqlState))
	}
	return slog.GroupValue(attributes...)
}

func validSQLState(code string) bool {
	if len(code) != 5 {
		return false
	}
	for _, c := range code {
		if (c < '0' || c > '9') && (c < 'A' || c > 'Z') {
			return false
		}
	}
	return true
}
