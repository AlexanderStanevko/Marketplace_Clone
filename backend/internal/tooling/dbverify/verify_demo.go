package dbverify

import (
	"context"
	"errors"
	"fmt"

	"github.com/jackc/pgx/v5"
)

func (w workflow) verifyDemoSeed(ctx context.Context, s scratch) error {
	cfg, err := pgx.ParseConfig(s.ownerURL(s.port, s.database, s.guard()))
	if err != nil {
		return errors.New("disposable demo seed configuration failed")
	}
	conn, err := (target{config: cfg}).connect(ctx)
	if err != nil {
		return err
	}
	defer closeConnection(conn)
	tx, err := conn.Begin(ctx)
	if err != nil {
		return errors.New("could not start disposable demo verification")
	}
	defer tx.Rollback(context.WithoutCancel(ctx))

	if _, err := tx.Exec(ctx, "SELECT foundation_verify.assert_disposable()"); err != nil {
		return errors.New(disposableRefusal)
	}
	if err := w.runDemoSeed(ctx, tx, s.refused, scratchOwner); !errors.Is(err, errDemoIdentity) {
		return errors.New("demo seed did not refuse a mismatched database")
	}
	if err := w.runDemoSeed(ctx, tx, s.database, scratchRuntime); !errors.Is(err, errDemoIdentity) {
		return errors.New("demo seed did not refuse a mismatched owner")
	}
	if err := w.verifyDemoVersionGuard(ctx, tx, s.database); err != nil {
		return err
	}
	purchase, err := w.sql("verification", "demo_purchase.sql")
	if err != nil {
		return err
	}
	replay, err := w.sql("verification", "demo_replay.sql")
	if err != nil {
		return err
	}
	if err := w.runDemoSeed(ctx, tx, s.database, scratchOwner); err != nil {
		return fmt.Errorf("disposable demo seed: %w", err)
	}
	if _, err := tx.Exec(ctx, purchase); err != nil {
		return errors.New("demo stock, launch dates or purchase verification failed")
	}
	if err := w.runDemoSeed(ctx, tx, s.database, scratchOwner); err != nil {
		return fmt.Errorf("disposable demo replay: %w", err)
	}
	if _, err := tx.Exec(ctx, replay); err != nil {
		return errors.New("demo replay did not preserve the later purchase and sold key")
	}
	if err := tx.Rollback(ctx); err != nil {
		return errors.New("could not roll back disposable demo verification")
	}
	fmt.Fprintln(w.out, "Disposable demo target guards, launch stock, current banners and sales, and purchase-preserving replay passed")
	return nil
}

func (w workflow) verifyDemoVersionGuard(ctx context.Context, tx pgx.Tx, name string) error {
	probe, err := tx.Begin(ctx)
	if err != nil {
		return errors.New("could not start demo migration guard check")
	}
	defer probe.Rollback(context.WithoutCancel(ctx))
	if _, err := probe.Exec(ctx, "INSERT INTO public.goose_db_version (version_id, is_applied) VALUES ($1, true)", demoVersion+1); err != nil {
		return errors.New("could not prepare disposable demo migration guard check")
	}
	if err := w.runDemoSeed(ctx, probe, name, scratchOwner); !errors.Is(err, errDemoIdentity) {
		return errors.New("demo seed did not refuse a different migration version")
	}
	return probe.Rollback(ctx)
}
