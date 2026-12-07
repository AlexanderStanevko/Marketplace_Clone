package dbverify

import (
	"context"
	"crypto/rand"
	"errors"
	"fmt"
	"strings"
)

func (w workflow) verifyDevelopment(ctx context.Context) (err error) {
	owner := newContainer()
	defer func() { err = errors.Join(err, w.cleanup(ctx, owner)) }()
	name, unmarked := "marketplace_dev_verify_"+randomHex(8), "marketplace_dev_verify_"+randomHex(8)
	bootstrapPassword, ownerPassword, marker := rand.Text(), rand.Text(), randomHex(16)
	port, err := w.startPostgres(ctx, owner, name, bootstrapPassword)
	if err != nil {
		return err
	}
	env := map[string]string{"DEV_OWNER_PASSWORD": ownerPassword, "DEV_REFUSED_DATABASE": unmarked}
	if err := w.psql(ctx, owner, name, bootstrapRole, "", env, mountedSQL("safety/bootstrap_development_test.sql")...).err; err != nil {
		return err
	}
	raw := scratchURL(developmentOwner, ownerPassword, port, name, "")
	dev, err := parseTarget(raw)
	if err != nil {
		return err
	}
	if err := w.develop(ctx, dev, marker, true, name); err != nil {
		return err
	}
	if err := w.migrate(ctx, raw, "up"); err != nil {
		return err
	}
	if err := w.refuseUnmarkedDevelopment(ctx, scratchURL(developmentOwner, ownerPassword, port, unmarked, ""), marker); err != nil {
		return err
	}
	if err := w.refuseUnsafeDevelopment(ctx, owner, dev, marker); err != nil {
		return err
	}
	for range 2 {
		if err := w.develop(ctx, dev, marker, false, ""); err != nil {
			return err
		}
	}
	guard := developmentOptions(name, marker)
	purchase := w.psql(ctx, owner, name, developmentOwner, guard+" -c marketplace.dev_test_opt_in=yes", nil, mountedSQL("verification/development_purchase.sql")...)
	if purchase.err != nil {
		return fmt.Errorf("create later synthetic purchase: %w", purchase.err)
	}
	snapshot := func() result {
		return w.psql(ctx, owner, name, developmentOwner, "", nil, mountedSQL("verification/development_snapshot.sql")...)
	}
	before := snapshot()
	if before.err != nil || len(before.stdout) != 32 {
		return errors.New("later purchase snapshot missing")
	}
	if err := w.docker(ctx, "restart run-owned development database", "restart", owner.name).err; err != nil {
		return err
	}
	if err := w.waitReady(ctx, owner, name); err != nil {
		return err
	}
	port, err = w.hostPort(ctx, owner)
	if err != nil {
		return err
	}
	dev, err = parseTarget(scratchURL(developmentOwner, ownerPassword, port, name, ""))
	if err != nil {
		return err
	}
	if err := waitTarget(ctx, dev); err != nil {
		return err
	}
	if err := w.develop(ctx, dev, marker, false, ""); err != nil {
		return err
	}
	after := snapshot()
	if after.err != nil || before.stdout != after.stdout {
		return errors.New("later purchase changed across restart and reseed")
	}
	fmt.Fprintln(w.out, "PostgreSQL restart and development reseed preserved the later purchase and SOLD key")
	return nil
}

func (w workflow) refuseUnmarkedDevelopment(ctx context.Context, raw, marker string) error {
	selected, err := parseTarget(raw)
	if err != nil {
		return err
	}
	if err := w.migrate(ctx, raw, "up"); err != nil {
		return err
	}
	if err := w.develop(ctx, selected, marker, false, ""); err == nil || err.Error() != developmentRefusal {
		return errors.New("unmarked migrated local development database was not refused")
	}
	if err := w.develop(ctx, selected, marker, true, selected.config.Database); err == nil {
		return errors.New("enrollment did not refuse a migrated database")
	}
	fmt.Fprintln(w.out, "Migrated development decoy refused seeding and enrollment")
	return nil
}

func developmentOptions(name, marker string) string {
	return "-c marketplace.development_opt_in=yes -c marketplace.development_database=" + name + " -c marketplace.development_marker=" + marker
}

func (w workflow) refuseUnsafeDevelopment(ctx context.Context, owner container, dev target, marker string) error {
	name := dev.config.Database
	guard := developmentOptions(name, marker)
	for _, attempt := range []struct{ role, settings string }{
		{developmentOwner, ""},
		{developmentOwner, developmentOptions(name, strings.Repeat("0", len(marker)))},
		{developmentOwner, developmentOptions(name+"_wrong", marker)},
		{bootstrapRole, guard},
	} {
		for _, file := range []string{"seeds/development.sql", "seeds/clock.sql", "seeds/catalog.sql", "seeds/commerce.sql", "seeds/homepage.sql", "seeds/fixture.sql"} {
			if !refusedBy(w.psql(ctx, owner, name, attempt.role, attempt.settings, nil, mountedSQL(file)...), developmentRefusal) {
				return fmt.Errorf("development guard did not refuse unauthorized direct SQL: %s", file)
			}
		}
	}
	for _, file := range []string{"seeds/disposable.sql", "verification/seed_replay.sql", "verification/performance_fixture.sql", "verification/explain.sql"} {
		if !refusedBy(w.psql(ctx, owner, name, developmentOwner, guard, nil, mountedSQL(file)...), "foundation_verify") {
			return fmt.Errorf("development identity did not refuse disposable SQL: %s", file)
		}
	}
	down := w.gooseRun(ctx, dev.raw, "down-to", "0")
	if !refusedBy(down, "foundation_verify") {
		return errors.New("development identity did not refuse Goose rollback")
	}
	if err := w.develop(ctx, dev, strings.Repeat("0", len(marker)), false, ""); err == nil || err.Error() != developmentRefusal {
		return errors.New("development CLI did not refuse the wrong marker")
	}
	fmt.Fprintln(w.out, "Development guards refused wrong database, role, marker, missing opt-in and disposable SQL")
	return nil
}
