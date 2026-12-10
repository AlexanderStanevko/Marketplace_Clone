package database

import (
	"crypto/tls"

	"github.com/jackc/pgx/v5"
)

func verifiesPoolHosts(options *pgx.ConnConfig) bool {
	if !verifiesHost(options.Host, options.TLSConfig) {
		return false
	}
	for _, fallback := range options.Fallbacks {
		if !verifiesHost(fallback.Host, fallback.TLSConfig) {
			return false
		}
	}
	return true
}

func verifiesHost(host string, policy *tls.Config) bool {
	return host != "" && policy != nil && !policy.InsecureSkipVerify && policy.ServerName == host
}
