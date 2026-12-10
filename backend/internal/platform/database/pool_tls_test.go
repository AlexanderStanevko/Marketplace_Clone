package database

import (
	"crypto/tls"
	"testing"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
)

func TestProductionPoolRequiresVerifiedTLSForEveryHost(t *testing.T) {
	const hostname = "database.example.invalid"
	options, err := pgx.ParseConfig("postgres://runtime@" + hostname + "/marketplace?sslmode=verify-full")
	if err != nil {
		t.Fatal(err)
	}
	if !verifiesPoolHosts(options) {
		t.Fatal("expected pgx verify-full policy to verify the configured hostname")
	}
	for _, policy := range []*tls.Config{
		nil,
		{InsecureSkipVerify: true, ServerName: "fallback.example.invalid"},
		{ServerName: hostname},
	} {
		options.Fallbacks = []*pgconn.FallbackConfig{{Host: "fallback.example.invalid", TLSConfig: policy}}
		if verifiesPoolHosts(options) {
			t.Error("pool must reject a fallback without certificate and hostname verification")
		}
	}
}
