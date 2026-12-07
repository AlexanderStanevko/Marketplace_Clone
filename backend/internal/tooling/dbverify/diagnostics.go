package dbverify

import (
	"errors"
	"fmt"
	"regexp"
	"slices"
	"strconv"
	"strings"
)

var (
	testSummary = regexp.MustCompile(`^ok[ \t]+[A-Za-z0-9_./-]+[ \t]+[0-9.]+s$`)
	failedTest  = regexp.MustCompile(`^--- FAIL: Test[A-Za-z0-9_/-]+\s+\([0-9.]+s\)$`)
	sqlState    = regexp.MustCompile(`\(SQLSTATE [0-9A-Z]{5}\)`)
	planTime    = regexp.MustCompile(`^Execution Time: [0-9.]+ ms$`)
	planNode    = regexp.MustCompile(`^\s*(?:->\s*)?((?:(?:Index Only|Index|Bitmap Heap|Bitmap Index|Seq|CTE|Subquery) Scan|Nested Loop|Hash Join|Merge Join|Aggregate|Sort|Limit))\b.*?\(actual time=([0-9.]+\.\.[0-9.]+) rows=([0-9.]+) loops=([0-9]+)\)`)
	planIndex   = regexp.MustCompile(`\bon (catalog_items_name_trgm_idx|products_name_trgm_idx|digital_keys_available_idx)\b|\busing (digital_keys_available_idx)\b`)
	planBuffers = regexp.MustCompile(`^Buffers: shared (?:hit=[0-9]+)(?: read=[0-9]+)?$`)
)

func (w workflow) printTests(r result) {
	for _, line := range strings.Split(r.stdout, "\n") {
		safe := strings.TrimSpace(line)
		if testSummary.MatchString(safe) || failedTest.MatchString(safe) {
			fmt.Fprintln(w.out, safe)
		}
		if code := sqlState.FindString(safe); code != "" {
			fmt.Fprintln(w.out, "  "+code)
		}
		for _, diagnostic := range []string{"could not connect to PostgreSQL", "invalid database connection configuration",
			"PostgreSQL refused the integration test target", "run the protected PostgreSQL verification command"} {
			if suffix := strings.SplitN(safe, ".go:", 2); len(suffix) == 2 && strings.Contains(suffix[1], diagnostic) {
				fmt.Fprintln(w.out, "  "+diagnostic)
			}
		}
	}
}

func (w workflow) printPlans(output string) int {
	n := 0
	nodes := 0
	showedBuffers := false
	indexes := map[string]bool{}
	for _, line := range strings.Split(output, "\n") {
		if index := planIndex.FindStringSubmatch(line); index != nil {
			name := index[1] + index[2]
			if !indexes[name] {
				fmt.Fprintln(w.out, "  index", name)
				indexes[name] = true
			}
		}
		if node := planNode.FindStringSubmatch(line); node != nil && nodes < 4 {
			fmt.Fprintf(w.out, "  %s actual=%s ms rows=%s loops=%s\n", node[1], node[2], node[3], node[4])
			nodes++
		}
		line = strings.TrimSpace(line)
		if planBuffers.MatchString(line) && !showedBuffers {
			fmt.Fprintln(w.out, "  "+line)
			showedBuffers = true
		}
		if planTime.MatchString(line) {
			n++
			fmt.Fprintf(w.out, "EXPLAIN %d %s\n", n, line)
			nodes, showedBuffers = 0, false
			clear(indexes)
		}
	}
	return n
}

var errSchemaDrift = errors.New("schema drift detected; target was checked read-only")
var safeObjectName = regexp.MustCompile(`^[a-z_][a-z0-9_]*(\.[a-z_][a-z0-9_]*)?$|^[a-z_][a-z0-9_]*\(\)$`)

func (w workflow) compare(actual, expected manifest) error {
	fmt.Fprintf(w.out, "Read-only schema target %s (PostgreSQL %d)\n", actual.database, actual.major)
	fmt.Fprintf(w.out, "Applied Goose versions: target %v, reference %v\n", actual.migrations, expected.migrations)
	fmt.Fprintln(w.out, "Compared public application objects and extension versions. Private guards, ownership, grants and data are outside the comparison.")
	var diffs []string
	for key, hash := range expected.objects {
		if got, ok := actual.objects[key]; !ok {
			diffs = append(diffs, describe("missing", key))
		} else if got != hash {
			diffs = append(diffs, describe("changed", key))
		}
	}
	for key := range actual.objects {
		if _, ok := expected.objects[key]; !ok {
			diffs = append(diffs, describe("unexpected", key))
		}
	}
	slices.Sort(diffs)
	const reportLimit = 50
	for _, diff := range diffs[:min(len(diffs), reportLimit)] {
		fmt.Fprintln(w.out, diff)
	}
	if len(diffs) > reportLimit {
		fmt.Fprintln(w.out, strconv.Itoa(len(diffs)-reportLimit)+" additional object differences")
	}
	if len(diffs) > 0 || !slices.Equal(actual.migrations, expected.migrations) {
		return errSchemaDrift
	}
	fmt.Fprintf(w.out, "Schema matched %d object fingerprints and applied migration records\n", len(actual.objects))
	return nil
}

func describe(change string, key object) string {
	// Unexpected object names can themselves contain sensitive strings.
	if change == "unexpected" || !safeObjectName.MatchString(key.name) {
		return change + " " + key.kind + " (name withheld)"
	}
	return change + " " + key.kind + " " + key.name
}
