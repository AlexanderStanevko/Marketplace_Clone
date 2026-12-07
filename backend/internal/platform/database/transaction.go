package database

import (
	"context"
	"errors"
	"fmt"
	"time"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/database/dbgen"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

const rollbackTimeout = 2 * time.Second

// InTransaction gives work one transaction-scoped SQL executor, including for dbgen.New.
func InTransaction(
	ctx context.Context,
	pool *pgxpool.Pool,
	timeout time.Duration,
	work func(context.Context, dbgen.DBTX) error,
) error {
	run, cancel := context.WithTimeout(ctx, timeout)
	defer cancel()
	return inTransaction(run, pool, pgx.TxOptions{IsoLevel: pgx.ReadCommitted}, work)
}

// InReadSnapshot uses the caller's deadline to bound all reads to one read-only snapshot.
func InReadSnapshot(ctx context.Context, pool *pgxpool.Pool, work func(context.Context, dbgen.DBTX) error) error {
	return inTransaction(ctx, pool, pgx.TxOptions{IsoLevel: pgx.RepeatableRead, AccessMode: pgx.ReadOnly}, work)
}

func inTransaction(
	ctx context.Context,
	pool *pgxpool.Pool,
	options pgx.TxOptions,
	work func(context.Context, dbgen.DBTX) error,
) (err error) {
	tx, err := pool.BeginTx(ctx, options)
	if err != nil {
		return fmt.Errorf("begin transaction: %w", err)
	}
	defer func() {
		cleanup, cancel := context.WithTimeout(context.WithoutCancel(ctx), rollbackTimeout)
		defer cancel()
		if rollbackErr := tx.Rollback(cleanup); rollbackErr != nil && !errors.Is(rollbackErr, pgx.ErrTxClosed) {
			err = errors.Join(err, fmt.Errorf("roll back transaction: %w", rollbackErr))
		}
	}()

	if err := work(ctx, tx); err != nil {
		return err
	}
	if err := tx.Commit(ctx); err != nil {
		return fmt.Errorf("commit transaction: %w", err)
	}
	return nil
}
