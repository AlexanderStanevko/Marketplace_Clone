package dbverify

import (
	"context"
	"errors"
	"flag"
	"fmt"
	"io"
	"os"
	"time"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/tooling/projectroot"
)

const (
	verifyCommand        = "verify"
	migrateCommand       = "migrate-up"
	enrollCommand        = "enroll-development"
	seedCommand          = "seed-development"
	demoCommand          = "seed-neon-demo"
	schemaCommand        = "schema-check"
	migrationURLEnv      = "MIGRATION_DATABASE_URL"
	developmentURLEnv    = "DEVELOPMENT_DATABASE_URL"
	developmentMarkerEnv = "DEVELOPMENT_DATABASE_MARKER"
	schemaURLEnv         = "SCHEMA_DATABASE_URL"
	gooseVersion         = "v3.26.0"
	workflowTimeout      = 20 * time.Minute
)

type options struct {
	command, root, goose, database, endpoint string
	race                                     bool
}

func parse(args []string, out io.Writer) (options, error) {
	if len(args) == 0 || args[0] == "--help" || args[0] == "-h" {
		fmt.Fprintln(out, "dbverify <verify|migrate-up|enroll-development|seed-development|seed-neon-demo|schema-check> [flags]")
		if len(args) > 0 {
			return options{}, flag.ErrHelp
		}
		return options{}, errors.New("a workflow is required")
	}
	opts := options{command: args[0]}
	flags := flag.NewFlagSet(opts.command, flag.ContinueOnError)
	// flag's errors may contain arbitrary user supplied values.
	flags.SetOutput(io.Discard)
	flags.StringVar(&opts.root, "root", "", "backend module root")
	if opts.command != enrollCommand && opts.command != seedCommand && opts.command != demoCommand {
		flags.StringVar(&opts.goose, "goose", "goose", "path to pinned Goose executable")
	}
	approved := true
	switch opts.command {
	case verifyCommand:
		flags.BoolVar(&approved, "confirm-disposable", false, "authorize fresh isolated verification resources")
		flags.BoolVar(&opts.race, "race", false, "run Go race tests in Linux")
	case enrollCommand, seedCommand:
		flags.BoolVar(&approved, "confirm-development", false, "authorize the enrolled local development workflow")
		if opts.command == enrollCommand {
			flags.StringVar(&opts.database, "database", "", "exact database name to enroll")
		}
	case demoCommand:
		flags.BoolVar(&approved, "confirm-neon-production", false, "authorize the initial production-branch demo fixtures")
		flags.StringVar(&opts.endpoint, "endpoint", "", "exact direct Neon endpoint hostname copied from the production branch")
	case migrateCommand, schemaCommand:
	default:
		return options{}, errors.New("unknown dbverify workflow")
	}
	if err := flags.Parse(args[1:]); errors.Is(err, flag.ErrHelp) {
		fmt.Fprintf(out, "dbverify %s\n", opts.command)
		flags.SetOutput(out)
		flags.PrintDefaults()
		return options{}, err
	} else if err != nil || flags.NArg() != 0 {
		return options{}, errors.New("invalid arguments (see workflow --help)")
	}
	if !approved {
		return options{}, errors.New("explicit workflow confirmation is required (see --help)")
	}
	if opts.command == enrollCommand && !developmentName.MatchString(opts.database) {
		return options{}, errors.New("enrollment requires the exact local development database name")
	}
	return opts, nil
}

func Run(parent context.Context, args []string, out io.Writer) error {
	opts, err := parse(args, out)
	if errors.Is(err, flag.ErrHelp) {
		return nil
	}
	if err != nil {
		return err
	}
	root, _, err := projectroot.Resolve(opts.root)
	if err != nil {
		return err
	}
	ctx, cancel := context.WithTimeout(parent, workflowTimeout)
	defer cancel()

	w := workflow{run: process{dir: root}, goose: opts.goose, out: out}
	switch opts.command {
	case verifyCommand:
		return w.verify(ctx, opts.race)
	case demoCommand:
		return w.seedNeonDemo(ctx, opts.endpoint)
	case migrateCommand:
		url, err := externalTarget(migrationURLEnv, os.Getenv, false)
		if err != nil {
			return err
		}
		if err := w.checkGoose(ctx); err != nil {
			return err
		}
		return w.migrate(ctx, url.raw, "up")
	case schemaCommand:
		url, err := externalTarget(schemaURLEnv, os.Getenv, false)
		if err != nil {
			return err
		}
		return w.schemaCheck(ctx, url)
	case enrollCommand, seedCommand:
		url, err := externalTarget(developmentURLEnv, os.Getenv, true)
		if err != nil {
			return err
		}
		return w.develop(ctx, url, os.Getenv(developmentMarkerEnv), opts.command == enrollCommand, opts.database)
	}
	return errors.New("invalid workflow")
}
