package dbverify

import (
	"context"
	"errors"
	"fmt"
	"os"
	"reflect"
	"slices"
	"strings"
	"testing"
	"time"
)

func TestChildEnvironmentAndCommandDoNotPublishSecrets(t *testing.T) {
	const fake = "fake:password%variant"
	base := []string{
		"Path=tools", "pGoptions=unexpected", "GOOSE_DBSTRING=unexpected", "DATABASE_URL=unexpected",
		"TEST_DATABASE_URL=unexpected", demoURLEnv + "=unexpected", "POSTGRES_PASSWORD=unexpected",
		"POSTGRES_USER=unexpected", "AUTH_CSRF_SECRET=unexpected", "CHECKOUT_QUOTE_SECRET=unexpected",
	}
	env := map[string]string{"POSTGRES_PASSWORD": fake}
	if got := childEnv(base, env); !slices.Equal(got, []string{"Path=tools", "POSTGRES_PASSWORD=" + fake}) {
		t.Fatal("child environment is not isolated")
	}
	args := containerArgs(container{name: "test", identity: "test-id"}, env, []string{"--mount", readonlyMount("checkout, with space", mountDB), postgresImage})
	if got := strings.Join(args, " "); strings.Contains(got, fake) || !strings.Contains(got, "--env POSTGRES_PASSWORD") ||
		!strings.Contains(got, `"source=checkout, with space"`) {
		t.Fatal("Docker arguments omit identity, a quoted mount or named environment")
	}
}

func TestProcessTimeoutCancellationAndSafeFailure(t *testing.T) {
	binary, err := os.Executable()
	if err != nil {
		t.Fatal(err)
	}
	run := process{dir: t.TempDir()}
	for _, tc := range []struct {
		name, mode, reason string
		timeout            time.Duration
		cancelFirst        bool
	}{
		{"exit", "error", "exit 17", 15 * time.Second, false},
		{"oversized", "overflow", "output exceeded capture limit", 15 * time.Second, false},
		{"timeout", "wait", "deadline exceeded", 150 * time.Millisecond, false},
		{"cancel", "wait", "context canceled", 2 * time.Second, true},
	} {
		t.Run(tc.name, func(t *testing.T) {
			ctx, cancel := context.WithCancel(t.Context())
			defer cancel()
			if tc.cancelFirst {
				cancel()
			}
			call := invocation{step: "test child", tool: binary, args: []string{"-test.run=^TestProcessHelper$"},
				env: map[string]string{"DBVERIFY_HELPER": tc.mode}, timeout: tc.timeout}
			got := run.call(ctx, call)
			if got.err == nil || !strings.Contains(got.err.Error(), tc.reason) ||
				strings.Contains(got.err.Error(), "fake-secret") || strings.Contains(got.err.Error(), "fake%2Dsecret") {
				t.Fatal("child failure is missing its safe category")
			}
		})
	}
}

func TestProcessHelper(t *testing.T) {
	switch os.Getenv("DBVERIFY_HELPER") {
	case "error":
		fmt.Fprintln(os.Stdout, "fake-secret")
		fmt.Fprintln(os.Stderr, "fake%2Dsecret")
		os.Exit(17)
	case "wait":
		time.Sleep(10 * time.Second)
	case "overflow":
		fmt.Fprint(os.Stdout, strings.Repeat("x", outputLimit+1))
	}
}

func TestCleanupUsesIndependentContextAndOwnedID(t *testing.T) {
	parent, cancel := context.WithCancel(t.Context())
	cancel()
	owner := container{name: "unit-name", identity: "unit-label"}
	id := strings.Repeat("a", 64)
	failed := errors.New("cleanup failed")
	for _, tt := range []struct {
		name, found string
		removalErr  error
		wantCalls   int
		wantErr     bool
	}{
		{"owned", id, nil, 2, false},
		{"not ours", "", nil, 1, false},
		{"ambiguous", id + "\n" + id, nil, 1, true},
		{"removal failed", id, failed, 2, true},
	} {
		t.Run(tt.name, func(t *testing.T) {
			calls := 0
			err := removeOwned(parent, owner, func(ctx context.Context, _ string, args ...string) result {
				calls++
				if ctx.Err() != nil {
					t.Fatal("cleanup inherited cancellation")
				}
				if calls == 1 {
					if !slices.Contains(args, "label="+runLabel+"=unit-label") || !slices.Contains(args, "name=^/unit-name$") {
						t.Fatal("cleanup ignored ownership filters")
					}
					return result{stdout: tt.found}
				}
				if !reflect.DeepEqual(args, []string{"rm", "-f", "-v", id}) {
					t.Fatal("cleanup selected a different resource")
				}
				return result{err: tt.removalErr}
			})
			if calls != tt.wantCalls || (err != nil) != tt.wantErr {
				t.Fatal("unexpected cleanup result")
			}
		})
	}
}
