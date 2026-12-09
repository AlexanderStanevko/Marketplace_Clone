package config

import (
	"encoding/base64"
	"fmt"
	"net"
	"net/url"
	"strconv"
	"strings"
)

const (
	authModeEnv     = "AUTH_MODE"
	authOriginEnv   = "AUTH_ORIGIN"
	authSecretEnv   = "AUTH_CSRF_SECRET"
	authIPLimitEnv  = "AUTH_IP_LIMIT"
	authAccountEnv  = "AUTH_ACCOUNT_LIMIT"
	authHashEnv     = "AUTH_HASH_CONCURRENCY"
	authProduction  = "production"
	authDevelopment = "development"
)

type Auth struct {
	Enabled, Secure                   bool
	Origin                            string
	Secret                            [32]byte
	IPLimit, AccountLimit, Concurrent int
}

func loadAuth(lookup func(string) (string, bool)) (Auth, error) {
	mode, _ := lookup(authModeEnv)
	origin, _ := lookup(authOriginEnv)
	secret, _ := lookup(authSecretEnv)
	if mode == "" && origin == "" && secret == "" {
		return Auth{}, nil
	}
	if mode != authProduction && mode != authDevelopment {
		return Auth{}, fmt.Errorf("%s must be production or development when auth is configured", authModeEnv)
	}
	a := Auth{Enabled: true, Secure: mode == authProduction, Origin: origin}
	address, err := url.Parse(origin)
	if err != nil || address.Hostname() == "" || address.String() != origin ||
		origin != address.Scheme+"://"+address.Host || address.User != nil {
		return Auth{}, fmt.Errorf("%s must be exactly the browser origin", authOriginEnv)
	}
	host := address.Hostname()
	if host != strings.ToLower(host) || !canonicalOriginPort(address) {
		return Auth{}, fmt.Errorf("%s must be exactly the browser origin", authOriginEnv)
	}
	if a.Secure && address.Scheme != "https" ||
		!a.Secure && (address.Scheme != "http" || (host != "localhost" && !net.ParseIP(host).IsLoopback())) {
		return Auth{}, fmt.Errorf("%s requires HTTPS in production or loopback HTTP in development", authOriginEnv)
	}
	encoding := base64.RawURLEncoding.Strict()
	key, err := encoding.DecodeString(secret)
	if err != nil || len(key) != len(a.Secret) || encoding.EncodeToString(key) != secret {
		return Auth{}, fmt.Errorf("%s requires 32 random bytes encoded as unpadded URL-safe base64", authSecretEnv)
	}
	copy(a.Secret[:], key)
	if a.Secret == ([32]byte{}) {
		return Auth{}, fmt.Errorf("%s must not be all zeroes", authSecretEnv)
	}
	for _, limit := range []struct {
		target        *int
		env           string
		fallback, max int
	}{
		{&a.IPLimit, authIPLimitEnv, 60, 1000},
		{&a.AccountLimit, authAccountEnv, 12, 100},
		{&a.Concurrent, authHashEnv, 4, 16},
	} {
		*limit.target = limit.fallback
		if value, ok := lookup(limit.env); ok {
			number, err := strconv.Atoi(value)
			if err != nil || number < 1 || number > limit.max {
				return Auth{}, fmt.Errorf("%s must be between 1 and %d", limit.env, limit.max)
			}
			*limit.target = number
		}
	}
	return a, nil
}

func canonicalOriginPort(address *url.URL) bool {
	port := address.Port()
	if port == "" {
		return !strings.HasSuffix(address.Host, ":")
	}
	number, err := strconv.ParseUint(port, 10, 16)
	return err == nil && strconv.FormatUint(number, 10) == port &&
		!(address.Scheme == "https" && port == "443") &&
		!(address.Scheme == "http" && port == "80")
}
