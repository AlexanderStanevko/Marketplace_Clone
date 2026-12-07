package projectroot

import (
	"errors"
	"os"
	"path/filepath"
	"strings"
)

// Resolve searches only the working directory and its backend child unless given an explicit root.
func Resolve(explicit string) (root, module string, err error) {
	candidates := []string{explicit}
	if explicit == "" {
		candidates = []string{".", "backend"}
	}
	for _, candidate := range candidates {
		absolute, err := filepath.Abs(candidate)
		if err != nil {
			continue
		}
		mod, err := os.ReadFile(filepath.Join(absolute, "go.mod"))
		if err != nil {
			continue
		}
		fields := strings.Fields(strings.SplitN(string(mod), "\n", 2)[0])
		if len(fields) != 2 || fields[0] != "module" {
			continue
		}
		if info, err := os.Stat(filepath.Join(absolute, "db", "migrations")); err != nil || !info.IsDir() {
			continue
		}
		if info, err := os.Stat(filepath.Join(absolute, "sqlc.yaml")); err != nil || info.IsDir() {
			continue
		}
		return absolute, fields[1], nil
	}
	return "", "", errors.New("backend module root required (use --root or run from backend or the repository root)")
}
