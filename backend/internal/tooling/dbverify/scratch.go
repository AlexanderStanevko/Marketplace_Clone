package dbverify

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"fmt"
	"path"
	"regexp"
	"strings"
)

const (
	bootstrapRole     = "marketplace_verify_bootstrap"
	scratchOwner      = "marketplace_verify_owner"
	scratchRuntime    = "marketplace_verify_runtime"
	disposableRefusal = "disposable database authorization refused"
	explainPlanCount  = 11
)

// Environment shared with the tagged PostgreSQL tests.
const (
	TestOwnerURLEnv   = "TEST_DATABASE_URL"
	TestRuntimeURLEnv = "TEST_RUNTIME_DATABASE_URL"
	TestRefusedURLEnv = "TEST_REFUSED_DATABASE_URL"
	TestRootEnv       = "TEST_BACKEND_ROOT"
)

var serverVersion = regexp.MustCompile(`^18\.[0-9]+(?:\.[0-9]+)?(?: \([^\r\n]*\))?$`)

type scratch struct {
	docker                                                          container
	database, refused, marker, port, ownerPassword, runtimePassword string
}

func randomHex(bytes int) string {
	data := make([]byte, bytes)
	rand.Read(data)
	return hex.EncodeToString(data)
}

func newScratch() scratch {
	return scratch{docker: newContainer(), database: "marketplace_verify_" + randomHex(8), refused: "marketplace_verify_" + randomHex(8),
		marker: randomHex(16), ownerPassword: rand.Text(), runtimePassword: rand.Text()}
}

func (s scratch) guard() string {
	return "-c marketplace.verify_opt_in=yes -c marketplace.verify_database=" + s.database + " -c marketplace.verify_marker=" + s.marker
}

func (s scratch) ownerURL(port, db, guard string) string {
	return scratchURL(scratchOwner, s.ownerPassword, port, db, guard)
}

func (w workflow) psql(ctx context.Context, owner container, database, role, guard string, env map[string]string, args ...string) result {
	settings := map[string]string{"PGOPTIONS": guard}
	docker := []string{"exec", "--env", "PGOPTIONS"}
	for _, key := range []string{"VERIFY_DATABASE", "VERIFY_REFUSED_DATABASE", "VERIFY_OWNER", "VERIFY_RUNTIME", "VERIFY_OWNER_PASSWORD", "VERIFY_RUNTIME_PASSWORD", "VERIFY_MARKER", "DEV_OWNER_PASSWORD", "DEV_REFUSED_DATABASE"} {
		if value, ok := env[key]; ok {
			settings[key] = value
			docker = append(docker, "--env", key)
		}
	}
	docker = append(docker, owner.name, "psql", "-X", "-qAt", "-v", "ON_ERROR_STOP=1", "-v", "VERBOSITY=terse", "-U", role, "-d", database)
	return w.run.call(ctx, invocation{step: "PostgreSQL SQL verification", tool: dockerTool, args: append(docker, args...), env: settings})
}

func mountedSQL(file string) []string { return []string{"-f", path.Join(mountDB, file)} }

func (w workflow) scratchSQL(ctx context.Context, s scratch, database, guard string, args ...string) result {
	return w.psql(ctx, s.docker, database, scratchOwner, guard, nil, args...)
}

func (w workflow) initializeScratch(ctx context.Context, s *scratch) error {
	port, err := w.startPostgres(ctx, s.docker, s.database, rand.Text())
	if err != nil {
		return err
	}
	s.port = port
	env := map[string]string{"VERIFY_DATABASE": s.database, "VERIFY_REFUSED_DATABASE": s.refused, "VERIFY_OWNER": scratchOwner,
		"VERIFY_RUNTIME": scratchRuntime, "VERIFY_OWNER_PASSWORD": s.ownerPassword, "VERIFY_RUNTIME_PASSWORD": s.runtimePassword, "VERIFY_MARKER": s.marker}
	if err := w.psql(ctx, s.docker, s.database, bootstrapRole, "", env, mountedSQL("safety/bootstrap_disposable.sql")...).err; err != nil {
		return fmt.Errorf("initialize disposable identity: %w", err)
	}
	for _, file := range []string{"safety/assertion.sql", "safety/seed_disposable.sql"} {
		if err := w.checkedScratchSQL(ctx, *s, file); err != nil {
			return err
		}
	}
	if err := w.scratchSQL(ctx, *s, s.database, s.guard(), "-c", "SELECT foundation_verify.assert_disposable()").err; err != nil {
		return err
	}
	v := w.scratchSQL(ctx, *s, s.database, s.guard(), "-c", "SHOW server_version")
	if v.err != nil || !serverVersion.MatchString(v.stdout) {
		return errors.New("disposable PostgreSQL 18 required")
	}
	// Do not display packaging metadata.
	fmt.Fprintln(w.out, "Disposable PostgreSQL", strings.Fields(v.stdout)[0])
	return nil
}

func (w workflow) checkedScratchSQL(ctx context.Context, s scratch, file string) error {
	r := w.scratchSQL(ctx, s, s.database, s.guard(), mountedSQL(file)...)
	if r.err != nil {
		return fmt.Errorf("%s: %w", file, r.err)
	}
	if file == "verification/explain.sql" && w.printPlans(r.stdout) != explainPlanCount {
		return fmt.Errorf("expected %d representative EXPLAIN ANALYZE results", explainPlanCount)
	}
	fmt.Fprintln(w.out, file, "passed")
	return nil
}

func refusedBy(r result, labels ...string) bool {
	if r.err == nil {
		return false
	}
	for _, label := range labels {
		if strings.Contains(r.stderr, label) || strings.Contains(r.stdout, label) {
			return true
		}
	}
	return false
}
