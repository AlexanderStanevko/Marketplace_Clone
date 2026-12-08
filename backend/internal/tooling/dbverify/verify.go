package dbverify

import (
	"context"
	"errors"
	"fmt"
	"path"
	"path/filepath"
	"strings"
)

func (w workflow) verify(ctx context.Context, race bool) (err error) {
	if err := w.checkGoose(ctx); err != nil {
		return err
	}
	s := newScratch()
	defer func() { err = errors.Join(err, w.cleanup(ctx, s.docker)) }()
	if err := w.initializeScratch(ctx, &s); err != nil {
		return err
	}
	owner := s.ownerURL(s.port, s.database, s.guard())
	decoy := s.ownerURL(s.port, s.refused, "")
	if err := w.migrate(ctx, owner, "validate"); err != nil {
		return err
	}
	if err := w.migrate(ctx, owner, "up"); err != nil {
		return err
	}
	if err := w.migrate(ctx, decoy, "up"); err != nil {
		return err
	}
	if err := w.refuseUnsafeScratch(ctx, s); err != nil {
		return err
	}
	if err := w.migrate(ctx, owner, "down-to", "0"); err != nil {
		return err
	}
	empty := w.scratchSQL(ctx, s, s.database, s.guard(), "-c", "SELECT count(*) FROM pg_tables WHERE schemaname='public' AND tablename <> 'goose_db_version'")
	if empty.err != nil || empty.stdout != "0" {
		return errors.New("application tables remain after authorized rollback")
	}
	if err := w.migrate(ctx, owner, "up"); err != nil {
		return err
	}
	if err := w.verifyDemoSeed(ctx, s); err != nil {
		return err
	}
	for _, file := range []string{"seeds/disposable.sql", "seeds/disposable.sql", "verification/seed_replay.sql", "audit.sql"} {
		if err := w.checkedScratchSQL(ctx, s, file); err != nil {
			return err
		}
	}
	grant := []string{"-v", "runtime_role=" + scratchRuntime, "-v", "target_database=" + s.database}
	if err := w.scratchSQL(ctx, s, s.database, s.guard(), append(grant, mountedSQL("runtime_grants.sql")...)...).err; err != nil {
		return err
	}
	if err := w.verifyGo(ctx, s, race); err != nil {
		return err
	}
	if err := w.checkedScratchSQL(ctx, s, "verification/explain.sql"); err != nil {
		return err
	}
	if err := w.verifySchemaComparison(ctx, s); err != nil {
		return err
	}
	return w.verifyDevelopment(ctx)
}

func (w workflow) refuseUnsafeScratch(ctx context.Context, s scratch) error {
	files := []string{"seeds/disposable.sql", "seeds/catalog.sql", "seeds/commerce.sql", "seeds/homepage.sql", "seeds/clock.sql",
		"seeds/fixture.sql", "verification/explain.sql", "verification/performance_fixture.sql", "verification/seed_replay.sql"}
	for _, file := range files {
		args := mountedSQL(file)
		decoy := w.scratchSQL(ctx, s, s.refused, s.guard(), args...)
		noOptIn := w.scratchSQL(ctx, s, s.database, "", args...)
		if !refusedBy(decoy, "foundation_verify", "foundation_seed") || !refusedBy(noOptIn, disposableRefusal) {
			return fmt.Errorf("unauthorized SQL did not fail at its guard: %s", file)
		}
	}
	wrong := strings.Replace(s.guard(), s.marker, strings.Repeat("0", len(s.marker)), 1)
	if !refusedBy(w.scratchSQL(ctx, s, s.database, wrong, mountedSQL("seeds/disposable.sql")...), disposableRefusal) {
		return errors.New("disposable SQL did not refuse the wrong marker")
	}
	for _, db := range []string{s.database, s.refused} {
		empty := w.scratchSQL(ctx, s, db, "", "-c", "SELECT (SELECT count(*) FROM catalog_items) + (SELECT count(*) FROM offers) + (SELECT count(*) FROM orders)")
		if empty.err != nil || empty.stdout != "0" {
			return errors.New("unauthorized SQL changed seed data")
		}
	}
	down := w.gooseRun(ctx, s.ownerURL(s.port, s.database, ""), "down-to", "0")
	if !refusedBy(down, disposableRefusal) {
		return errors.New("Goose rollback without authorization did not fail at the guard")
	}
	fmt.Fprintln(w.out, "Disposable guards refused migrated decoy, missing opt-in, wrong marker and unapproved rollback")
	return nil
}

func (w workflow) verifyGo(ctx context.Context, s scratch, race bool) (err error) {
	port, root := s.port, w.run.dir
	if race {
		port, root = postgresPort, path.Join(mountRepo, filepath.Base(w.run.dir))
	}
	env := map[string]string{TestOwnerURLEnv: s.ownerURL(port, s.database, s.guard()),
		TestRuntimeURLEnv: scratchURL(scratchRuntime, s.runtimePassword, port, s.database, s.guard()),
		TestRefusedURLEnv: s.ownerURL(port, s.refused, s.guard()), TestRootEnv: root}
	args := []string{"test", "-v", "-count=1", "-tags=integration"}
	var r result
	if race {
		helper := newContainer()
		defer func() { err = errors.Join(err, w.cleanup(ctx, helper)) }()
		mount := readonlyMount(filepath.Dir(w.run.dir), mountRepo)
		params := []string{"--network", "container:" + s.docker.name, "--mount", mount, "--workdir", root, linuxGoImage, "go"}
		if err := w.create(ctx, helper, env, append(params, append(args, "-race", "./...")...)...); err != nil {
			return err
		}
		r = w.run.call(ctx, invocation{step: "Go integration and race tests", tool: dockerTool, args: []string{"start", "-a", helper.name}, timeout: raceTimeout})
	} else {
		r = w.run.call(ctx, invocation{step: "Go integration tests", tool: "go", args: append(args, "./internal/platform/database"), env: env})
	}
	w.printTests(r)
	return r.err
}
