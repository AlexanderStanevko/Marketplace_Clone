package dbverify

import (
	"context"
	"errors"
	"fmt"

	"github.com/jackc/pgx/v5"
)

type object struct{ kind, name string }
type manifest struct {
	database   string
	major      int
	objects    map[object]string
	migrations []int64
}

func (w workflow) schemaCheck(ctx context.Context, selected target) (err error) {
	if err := w.checkGoose(ctx); err != nil {
		return err
	}
	actual, err := w.readManifest(ctx, selected)
	if err != nil {
		return err
	}
	s := newScratch()
	defer func() { err = errors.Join(err, w.cleanup(ctx, s.docker)) }()
	if err := w.initializeScratch(ctx, &s); err != nil {
		return err
	}
	if err := w.migrate(ctx, s.ownerURL(s.port, s.database, s.guard()), "up"); err != nil {
		return err
	}
	reference, err := parseTarget(s.ownerURL(s.port, s.database, ""))
	if err != nil {
		return err
	}
	expected, err := w.readManifest(ctx, reference)
	if err != nil {
		return err
	}
	return w.compare(actual, expected)
}

func (w workflow) readManifest(parent context.Context, selected target) (manifest, error) {
	ctx, cancel := context.WithTimeout(parent, sqlTimeout)
	defer cancel()
	output := manifest{objects: map[object]string{}}
	query, err := w.sql("verification", "schema_manifest.sql")
	if err != nil {
		return output, err
	}
	conn, err := selected.connect(ctx)
	if err != nil {
		return output, err
	}
	defer closeConnection(conn)
	err = pgx.BeginTxFunc(ctx, conn, pgx.TxOptions{IsoLevel: pgx.RepeatableRead, AccessMode: pgx.ReadOnly}, func(tx pgx.Tx) error {
		var goose, readOnly bool
		err := tx.QueryRow(ctx, `SELECT current_database(), current_setting('server_version_num')::integer / 10000,
   to_regclass('public.goose_db_version') IS NOT NULL, current_setting('transaction_read_only') = 'on'`).
			Scan(&output.database, &output.major, &goose, &readOnly)
		if err != nil || !readOnly || output.database != selected.config.Database || output.major != postgresMajor {
			return errors.New("schema inspection requires the expected PostgreSQL 18 database and a read-only transaction")
		}
		if _, err := tx.Exec(ctx, "SET LOCAL search_path = pg_catalog"); err != nil {
			return err
		}
		if err := readObjects(ctx, tx, query, output.objects); err != nil {
			return err
		}
		if !goose {
			return nil
		}
		rows, err := tx.Query(ctx, `SELECT version_id FROM (
   SELECT DISTINCT ON (version_id) version_id, is_applied FROM public.goose_db_version ORDER BY version_id, id DESC
   ) latest WHERE is_applied ORDER BY version_id`)
		if err != nil {
			return err
		}
		output.migrations, err = pgx.CollectRows(rows, pgx.RowTo[int64])
		return err
	})
	if err != nil {
		return output, errors.New("schema read-only inspection failed (check database identity, PostgreSQL version and metadata permissions)")
	}
	return output, nil
}

func readObjects(ctx context.Context, tx pgx.Tx, query string, objects map[object]string) error {
	rows, err := tx.Query(ctx, query)
	if err != nil {
		return err
	}
	var key object
	var hash string
	_, err = pgx.ForEachRow(rows, []any{&key.kind, &key.name, &hash}, func() error {
		if _, exists := objects[key]; exists {
			return errors.New("ambiguous catalog object")
		}
		objects[key] = hash
		return nil
	})
	return err
}

func (w workflow) verifySchemaComparison(ctx context.Context, s scratch) error {
	ref, err := parseTarget(s.ownerURL(s.port, s.database, ""))
	if err != nil {
		return err
	}
	decoy, err := parseTarget(s.ownerURL(s.port, s.refused, ""))
	if err != nil {
		return err
	}
	expected, err := w.readManifest(ctx, ref)
	if err != nil {
		return err
	}
	actual, err := w.readManifest(ctx, decoy)
	if err != nil {
		return err
	}
	if err := w.compare(actual, expected); err != nil {
		return err
	}

	direct := w.scratchSQL(ctx, s, s.refused, "", mountedSQL("seeds/development.sql")...)
	if !refusedBy(direct, "foundation_development") {
		return errors.New("unmarked migrated database did not refuse development SQL")
	}
	if err := w.develop(ctx, decoy, s.marker, false, ""); err == nil || err.Error() != developmentRefusal {
		return errors.New("unmarked migrated database did not refuse development data writes")
	}
	changed := w.scratchSQL(ctx, s, s.refused, "", "-c", "ALTER TABLE catalog_items ADD COLUMN dbverify_drift_probe text")
	if changed.err != nil {
		return changed.err
	}
	actual, err = w.readManifest(ctx, decoy)
	if err != nil {
		return err
	}
	if err := w.compare(actual, expected); !errors.Is(err, errSchemaDrift) {
		return errors.New("intentional drift at same Goose version was missed")
	}
	fmt.Fprintln(w.out, "Intentional schema drift was detected without modifying the inspected target")
	return nil
}
