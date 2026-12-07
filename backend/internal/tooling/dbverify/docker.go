package dbverify

import (
	"context"
	"crypto/rand"
	"encoding/csv"
	"errors"
	"fmt"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
	"time"
)

const (
	dockerTool     = "docker"
	postgresImage  = "postgres:18"
	linuxGoImage   = "golang:1.26-bookworm"
	runLabel       = "marketplace.dbverify.run"
	mountDB        = "/verification-db"
	mountRepo      = "/workspace"
	startupTimeout = 90 * time.Second
	cleanupTimeout = 30 * time.Second
)

var containerID = regexp.MustCompile(`^[a-f0-9]{64}$`)

type container struct{ name, identity string }

func newContainer() container {
	id := rand.Text()
	return container{name: "marketplace-dbverify-" + strings.ToLower(id), identity: id}
}

func (w workflow) docker(ctx context.Context, step string, args ...string) result {
	return w.run.call(ctx, invocation{step: step, tool: dockerTool, args: args})
}

func (w workflow) create(ctx context.Context, owner container, env map[string]string, args ...string) error {
	r := w.run.call(ctx, invocation{step: "create run-owned container", tool: dockerTool, args: containerArgs(owner, env, args), env: env})
	if r.err != nil {
		return r.err
	}
	if !containerID.MatchString(r.stdout) {
		return errors.New("unexpected Docker container identity")
	}
	return nil
}

func containerArgs(owner container, env map[string]string, args []string) []string {
	params := []string{"create", "--name", owner.name, "--label", runLabel + "=" + owner.identity}
	// Command arguments carry environment names only.
	for _, name := range []string{"POSTGRES_USER", "POSTGRES_DB", "POSTGRES_PASSWORD", TestOwnerURLEnv, TestRuntimeURLEnv, TestRefusedURLEnv, TestRootEnv} {
		if _, ok := env[name]; ok {
			params = append(params, "--env", name)
		}
	}
	return append(params, args...)
}

func (w workflow) cleanup(parent context.Context, owner container) error {
	return removeOwned(parent, owner, w.docker)
}

func removeOwned(parent context.Context, owner container, docker func(context.Context, string, ...string) result) error {
	ctx, cancel := context.WithTimeout(context.WithoutCancel(parent), cleanupTimeout)
	defer cancel()
	r := docker(ctx, "locate run-owned container for cleanup", "container", "ls", "--all", "--no-trunc",
		"--filter", "name=^/"+owner.name+"$", "--filter", "label="+runLabel+"="+owner.identity,
		"--format", "{{.ID}}")
	if r.err != nil {
		return r.err
	}
	if r.stdout == "" {
		return nil
	}
	if !containerID.MatchString(r.stdout) {
		return errors.New("cleanup refused ambiguous Docker ownership")
	}
	return docker(ctx, "clean up run-owned container and anonymous volume", "rm", "-f", "-v", r.stdout).err
}

func readonlyMount(source, target string) string {
	var field strings.Builder
	record := csv.NewWriter(&field)
	_ = record.Write([]string{"type=bind", "source=" + source, "target=" + target, "readonly"})
	record.Flush()
	return strings.TrimSuffix(field.String(), "\n")
}

func (w workflow) startPostgres(ctx context.Context, owner container, database, password string) (string, error) {
	env := map[string]string{"POSTGRES_USER": bootstrapRole, "POSTGRES_PASSWORD": password, "POSTGRES_DB": database}
	mount := readonlyMount(filepath.Join(w.run.dir, "db"), mountDB)
	if err := w.create(ctx, owner, env, "--publish", loopbackHost+"::"+postgresPort, "--mount", mount, postgresImage); err != nil {
		return "", err
	}
	if err := w.docker(ctx, "start PostgreSQL", "start", owner.name).err; err != nil {
		return "", err
	}
	port, err := w.hostPort(ctx, owner)
	if err != nil {
		return "", err
	}
	return port, w.waitReady(ctx, owner, database)
}

func (w workflow) hostPort(ctx context.Context, owner container) (string, error) {
	r := w.docker(ctx, "read PostgreSQL host port", "port", owner.name, postgresPort+"/tcp")
	if r.err != nil {
		return "", r.err
	}
	port, ok := strings.CutPrefix(r.stdout, loopbackHost+":")
	numeric, err := strconv.ParseUint(port, 10, 16)
	if !ok || err != nil || numeric == 0 {
		return "", errors.New("PostgreSQL requires a single random loopback port")
	}
	return port, nil
}

func (w workflow) waitReady(parent context.Context, owner container, database string) error {
	ctx, cancel := context.WithTimeout(parent, startupTimeout)
	defer cancel()
	for {
		r := w.docker(ctx, "wait for PostgreSQL", "exec", owner.name, "pg_isready", "-h", loopbackHost, "-U", bootstrapRole, "-d", database)
		if r.err == nil {
			return nil
		}
		select {
		case <-ctx.Done():
			return fmt.Errorf("PostgreSQL readiness: %w", ctx.Err())
		case <-time.After(time.Second):
		}
	}
}
