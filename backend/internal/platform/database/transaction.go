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
) (err error) {
	run, cancel := context.WithTimeout(ctx, timeout)
	defer cancel()
	tx, err := pool.BeginTx(run, pgx.TxOptions{IsoLevel: pgx.ReadCommitted})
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

	if err := work(run, tx); err != nil {
		return err
	}
	if err := tx.Commit(run); err != nil {
		return fmt.Errorf("commit transaction: %w", err)
	}
	return nil
}
