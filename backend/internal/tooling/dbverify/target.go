package dbverify

import (
	"context"
	"errors"
	"fmt"
	"net"
	"net/url"
	"regexp"
	"strconv"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
)

const (
	postgresMajor    = 18
	postgresPort     = "5432"
	loopbackHost     = "127.0.0.1"
	developmentOwner = "marketplace_dev_owner"
	connectTimeout   = 5 * time.Second
	sqlTimeout       = 45 * time.Second
)

var (
	identifier      = regexp.MustCompile(`^[a-z_][a-z0-9_]{0,62}$`)
	developmentName = regexp.MustCompile(`^marketplace_dev_[a-z0-9_]{1,47}$`)
	markerFormat    = regexp.MustCompile(`^[a-f0-9]{32}$`)
)

type target struct {
	raw    string
	config *pgx.ConnConfig
}

func externalTarget(key string, get func(string) string, development bool) (target, error) {
	// These libpq variables can change pgx's effective configuration or identity.
	for _, key := range []string{"PGDATABASE", "PGUSER", "PGPASSWORD", "PGPASSFILE", "PGHOST", "PGHOSTADDR", "PGPORT",
		"PGSERVICE", "PGSERVICEFILE", "PGOPTIONS", "PGSSLMODE", "PGSSLROOTCERT", "PGSSLCERT", "PGSSLKEY", "PGSSLNEGOTIATION",
		"PGSSLPASSWORD", "PGSSLCERTMODE", "PGSSLSNI", "PGCONNECT_TIMEOUT", "PGTARGETSESSIONATTRS", "PGAPPNAME",
		"PGTZ", "PGMINPROTOCOLVERSION", "PGMAXPROTOCOLVERSION", "PGCHANNELBINDING", "PGREQUIREAUTH"} {
		if get(key) != "" {
			return target{}, errors.New("unset inherited libpq connection variables before running dbverify")
		}
	}
	t, err := parseTarget(get(key))
	if err != nil {
		return target{}, fmt.Errorf("%s: %w", key, err)
	}
	if development && (t.config.Host != loopbackHost || t.config.User != developmentOwner || !developmentName.MatchString(t.config.Database)) {
		return target{}, errors.New("development requires a dedicated local owner and database over IPv4 loopback")
	}
	return t, nil
}

func parseTarget(raw string) (target, error) {
	invalid := errors.New("an explicit single-host PostgreSQL URL with role, password, port and database is required")
	if len(raw) > 4096 || strings.ContainsAny(raw, "\r\n\t ") {
		return target{}, invalid
	}
	u, err := url.Parse(raw)
	if err != nil || (u.Scheme != "postgresql" && u.Scheme != "postgres") || u.User == nil ||
		u.Fragment != "" || !identifier.MatchString(strings.TrimPrefix(u.Path, "/")) ||
		!identifier.MatchString(u.User.Username()) || u.Hostname() == "" || strings.ContainsAny(u.Hostname(), ",/%") {
		return target{}, invalid
	}
	password, ok := u.User.Password()
	port, portErr := strconv.ParseUint(u.Port(), 10, 16)
	if !ok || password == "" || strings.ContainsAny(password, "\x00\r\n") || portErr != nil || port == 0 {
		return target{}, invalid
	}
	query, err := url.ParseQuery(u.RawQuery)
	if err != nil {
		return target{}, invalid
	}
	for key, values := range query {
		if len(values) != 1 || (key != "sslmode" && key != "sslrootcert") {
			return target{}, errors.New("unsupported or conflicting PostgreSQL URL options")
		}
	}
	mode := query.Get("sslmode")
	if mode != "verify-full" && !(mode == "disable" && u.Hostname() == loopbackHost) {
		return target{}, errors.New("explicit verify-full TLS is required except for IPv4 loopback")
	}
	if mode == "disable" && query.Has("sslrootcert") {
		return target{}, invalid
	}
	u.RawQuery = encodeOptions(query)
	raw = u.String()
	cfg, err := pgx.ParseConfig(raw)
	if err != nil || cfg.Host != u.Hostname() || cfg.Port != uint16(port) ||
		cfg.Database != strings.TrimPrefix(u.Path, "/") || cfg.User != u.User.Username() || cfg.Password != password ||
		len(cfg.Fallbacks) != 0 || len(cfg.RuntimeParams) != 0 || (cfg.TLSConfig == nil) != (mode == "disable") {
		return target{}, errors.New("effective PostgreSQL configuration failed validation")
	}
	cfg.ConnectTimeout = connectTimeout
	cfg.RuntimeParams["statement_timeout"] = strconv.FormatInt(sqlTimeout.Milliseconds(), 10)
	return target{raw: raw, config: cfg}, nil
}

func (t target) connect(ctx context.Context) (*pgx.Conn, error) {
	conn, err := pgx.ConnectConfig(ctx, t.config)
	if err != nil {
		return nil, errors.New("database connection failed")
	}
	return conn, nil
}

func scratchURL(role, password, port, db, options string) string {
	query := url.Values{"sslmode": {"disable"}}
	if options != "" {
		query.Set("options", options)
	}
	u := url.URL{Scheme: "postgresql", User: url.UserPassword(role, password), Host: net.JoinHostPort(loopbackHost, port),
		Path: "/" + db, RawQuery: encodeOptions(query)}
	return u.String()
}

func encodeOptions(query url.Values) string {
	// Match libpq URI syntax. Its decoder treats plus signs literally.
	return strings.ReplaceAll(query.Encode(), "+", "%20")
}
func waitTarget(parent context.Context, selected target) error {
	ctx, cancel := context.WithTimeout(parent, startupTimeout)
	defer cancel()
	for {
		if conn, err := selected.connect(ctx); err == nil {
			closeConnection(conn)
			return nil
		}
		select {
		case <-ctx.Done():
			return fmt.Errorf("PostgreSQL host connection after restart: %w", ctx.Err())
		case <-time.After(time.Second):
		}
	}
}
