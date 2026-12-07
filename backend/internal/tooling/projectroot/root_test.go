package projectroot

import (
	"os"
	"path/filepath"
	"testing"
)

func TestResolveValidatesDiscoveryAndExplicitRoots(t *testing.T) {
	parent := t.TempDir()
	root := filepath.Join(parent, "backend")
	if err := os.MkdirAll(filepath.Join(root, "db", "migrations"), 0700); err != nil {
		t.Fatal(err)
	}
	for name, value := range map[string]string{"go.mod": "module example.invalid/backend\n", "sqlc.yaml": "version: '2'\n"} {
		if err := os.WriteFile(filepath.Join(root, name), []byte(value), 0600); err != nil {
			t.Fatal(err)
		}
	}
	t.Chdir(parent)
	for _, explicit := range []string{"", root} {
		got, module, err := Resolve(explicit)
		if err != nil || got != root || module != "example.invalid/backend" {
			t.Fatal("valid module was not discovered")
		}
	}
	t.Chdir(filepath.Join(root, "db", "migrations"))
	if _, _, err := Resolve(""); err == nil {
		t.Fatal("unexpected parent traversal")
	}
	if _, _, err := Resolve(parent); err == nil {
		t.Fatal("invalid explicit module root accepted")
	}
}
