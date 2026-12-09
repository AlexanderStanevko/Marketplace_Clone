package main

import (
	"go/ast"
	"go/token"
	"net/http"
	"path/filepath"
	"regexp"
	"slices"
	"strconv"
	"strings"
)

var (
	personalPath = regexp.MustCompile(`^(?:[A-Za-z]:[\\/]|\\\\[^\\]|/Users/|/home/)`)
	sqlStart     = regexp.MustCompile(`(?i)^\s*(?:SELECT|INSERT|UPDATE|DELETE|WITH|MERGE)\b`)
)

func protectedLayer(path string) bool {
	adapter := false
	for _, segment := range strings.Split(filepath.ToSlash(filepath.Dir(path)), "/") {
		switch segment {
		case "domain", "application", "transport", "httpserver":
			return true
		case "infrastructure":
			adapter = true
		}
	}
	return strings.HasPrefix(path, "internal/modules/") && !adapter
}

func forbiddenImport(path, module string) bool {
	if path == "database/sql" || strings.HasPrefix(path, "database/sql/") ||
		strings.HasPrefix(path, "github.com/jackc/pgx/") || path == "github.com/jackc/pgx" ||
		path == "github.com/jackc/pgtype" || path == "github.com/jackc/pgconn" {
		return true
	}
	local, ok := strings.CutPrefix(path, module+"/internal/")
	return ok && (local == "platform/database" || strings.HasPrefix(local, "platform/database/") ||
		strings.Contains("/"+local+"/", "/infrastructure/"))
}

func checkSource(path string, node ast.Node, add func(token.Pos, string, string)) {
	httpSource := strings.HasPrefix(path, "internal/platform/httpserver/") || strings.Contains(path, "/transport/")
	switch n := node.(type) {
	case *ast.BasicLit:
		if personalPath.MatchString(stringLiteral(n)) {
			add(n.Pos(), "path", "use validated roots and filepath for host filesystem paths")
		}
	case *ast.CallExpr:
		checkCall(path, httpSource, n, add)
	case *ast.BinaryExpr:
		if httpSource && (n.Op == token.EQL || n.Op == token.NEQ) &&
			(methodLiteral(n.X, n.Y) || methodLiteral(n.Y, n.X)) {
			add(n.Pos(), "http-method", "use a net/http method constant")
		}
	}
}

func checkCall(path string, httpSource bool, call *ast.CallExpr, add func(token.Pos, string, string)) {
	selector, ok := call.Fun.(*ast.SelectorExpr)
	if !ok {
		return
	}
	switch selector.Sel.Name {
	case "Exec", "Query", "QueryRow":
		if strings.HasPrefix(path, "internal/modules/") && len(call.Args) > 1 && sqlStart.MatchString(stringLiteral(call.Args[1])) {
			add(call.Args[1].Pos(), "inline-sql", "put application SQL in db/queries for sqlc")
		}
	case "WriteHeader":
		if httpSource && len(call.Args) == 1 {
			if v, ok := call.Args[0].(*ast.BasicLit); ok && v.Kind == token.INT {
				add(v.Pos(), "http-status", "use a net/http status constant")
			}
		}
	case "Handle", "HandleFunc":
		if httpSource && len(call.Args) > 0 && strings.HasPrefix(stringLiteral(call.Args[0]), "/") {
			add(call.Args[0].Pos(), "http-route", "use a named route constant")
		}
	}
}

func stringLiteral(expr ast.Expr) string {
	if v, ok := expr.(*ast.BasicLit); ok && v.Kind == token.STRING {
		decoded, _ := strconv.Unquote(v.Value)
		return decoded
	}
	return ""
}

func methodLiteral(field, literal ast.Expr) bool {
	selector, ok := field.(*ast.SelectorExpr)
	if !ok || selector.Sel.Name != "Method" {
		return false
	}
	return slices.Contains([]string{
		http.MethodGet, http.MethodHead, http.MethodPost, http.MethodPut, http.MethodPatch,
		http.MethodDelete, http.MethodConnect, http.MethodOptions, http.MethodTrace,
	}, stringLiteral(literal))
}
