package dbverify

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"slices"
	"strings"
	"time"
)

const (
	processTimeout = 3 * time.Minute
	raceTimeout    = 12 * time.Minute
	pipeTimeout    = 2 * time.Second
	outputLimit    = 1024 * 1024
)

type process struct{ dir string }

type invocation struct {
	step, tool string
	args       []string
	env        map[string]string
	timeout    time.Duration
}

type result struct {
	stdout, stderr string
	err            error
}

func (p process) call(parent context.Context, call invocation) result {
	timeout := call.timeout
	if timeout == 0 {
		timeout = processTimeout
	}
	ctx, cancel := context.WithTimeout(parent, timeout)
	defer cancel()
	cmd := exec.CommandContext(ctx, call.tool, call.args...)
	cmd.Dir, cmd.Env, cmd.WaitDelay = p.dir, childEnv(os.Environ(), call.env), pipeTimeout
	var stdout, stderr cappedBuffer
	cmd.Stdout, cmd.Stderr = &stdout, &stderr
	err := cmd.Run()
	r := result{stdout: strings.TrimSpace(stdout.data.String()), stderr: strings.TrimSpace(stderr.data.String())}
	if err == nil && !stdout.overflow && !stderr.overflow {
		return r
	}
	reason := "could not start"
	switch {
	case ctx.Err() != nil:
		reason = ctx.Err().Error()
	case stdout.overflow || stderr.overflow:
		reason = "output exceeded capture limit"
	case err != nil:
		var exit *exec.ExitError
		if errors.As(err, &exit) {
			reason = fmt.Sprintf("exit %d", exit.ExitCode())
		}
	}
	tool := filepath.Base(call.tool)
	if tool != "docker" && tool != "go" {
		tool = "goose"
	}
	r.err = fmt.Errorf("%s (%s): %s; raw output withheld", call.step, tool, reason)
	return r
}

func childEnv(base []string, overrides map[string]string) []string {
	child := make([]string, 0, len(base)+len(overrides))
	for _, pair := range base {
		key, _, _ := strings.Cut(pair, "=")
		key = strings.ToUpper(key)
		if _, ok := overrides[key]; ok {
			continue
		}
		if key == "DATABASE_URL" || key == demoURLEnv || key == "GOWORK" || strings.HasPrefix(key, "PG") ||
			strings.HasPrefix(key, "GOOSE_") || strings.HasPrefix(key, "TEST_") ||
			strings.HasPrefix(key, "MIGRATION_DATABASE_") || strings.HasPrefix(key, "DEVELOPMENT_DATABASE_") ||
			strings.HasPrefix(key, "SCHEMA_DATABASE_") || strings.HasPrefix(key, "POSTGRES_") ||
			key == "AUTH_CSRF_SECRET" || key == "CHECKOUT_QUOTE_SECRET" {
			continue
		}
		child = append(child, pair)
	}
	keys := make([]string, 0, len(overrides))
	for key := range overrides {
		keys = append(keys, key)
	}
	slices.Sort(keys)
	for _, key := range keys {
		child = append(child, key+"="+overrides[key])
	}
	return child
}

type cappedBuffer struct {
	data     bytes.Buffer
	overflow bool
}

func (b *cappedBuffer) Write(data []byte) (int, error) {
	remaining := outputLimit - b.data.Len()
	b.overflow = b.overflow || len(data) > remaining
	_, _ = b.data.Write(data[:min(len(data), remaining)])
	return len(data), nil
}

type workflow struct {
	run   process
	goose string
	out   io.Writer
}

func (w workflow) checkGoose(ctx context.Context) error {
	r := w.run.call(ctx, invocation{step: "check pinned migration tool", tool: w.goose, args: []string{"-version"}})
	if r.err != nil {
		return r.err
	}
	if r.stdout != "goose version: "+gooseVersion && r.stderr != "goose version: "+gooseVersion {
		return errors.New("verification requires Goose " + gooseVersion)
	}
	return nil
}

func (w workflow) gooseRun(ctx context.Context, url string, args ...string) result {
	return w.run.call(ctx, invocation{step: "Goose " + strings.Join(args, " "), tool: w.goose,
		args: append([]string{"-env=none", "-timeout", sqlTimeout.String(), "-dir", "db/migrations"}, args...),
		env:  map[string]string{"GOOSE_DRIVER": "postgres", "GOOSE_DBSTRING": url}})
}

func (w workflow) migrate(ctx context.Context, url string, args ...string) error {
	if err := w.gooseRun(ctx, url, args...).err; err != nil {
		return err
	}
	fmt.Fprintln(w.out, "Goose", strings.Join(args, " "), "passed")
	return nil
}
