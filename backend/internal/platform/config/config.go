package config

import (
	"fmt"
	"log/slog"
	"net"
	"os"
	"strconv"
	"time"
)

const (
	defaultHTTPAddr = "127.0.0.1:8080"
	defaultLogLevel = slog.LevelInfo
	httpAddrEnv     = "HTTP_ADDR"
	portEnv         = "PORT"
	webRootEnv      = "WEB_ROOT"
	logLevelEnv     = "LOG_LEVEL"
	appModeEnv      = "APP_MODE"
	productionMode  = "production"
	developmentMode = "development"
)

type Settings struct {
	HTTPAddr                    string
	WebRoot                     string
	LogLevel                    slog.Level
	Database                    Database
	Auth                        Auth
	CheckoutSecret              [32]byte
	ExchangeRateRefreshInterval time.Duration
}

func Load() (Settings, error) {
	return load(os.LookupEnv)
}

func load(lookup func(string) (string, bool)) (Settings, error) {
	settings := Settings{HTTPAddr: defaultHTTPAddr, LogLevel: defaultLogLevel}
	mode, explicit := lookup(appModeEnv)
	if explicit && mode != developmentMode && mode != productionMode {
		return Settings{}, fmt.Errorf("%s must be development or production", appModeEnv)
	}

	if address, present := lookup(httpAddrEnv); present {
		_, port, err := net.SplitHostPort(address)
		number, portErr := strconv.ParseUint(port, 10, 16)
		if err != nil || portErr != nil || number == 0 {
			return Settings{}, fmt.Errorf("%s must be a host and numeric port between 1 and 65535", httpAddrEnv)
		}
		settings.HTTPAddr = address
	} else if port, present := lookup(portEnv); present {
		number, err := strconv.ParseUint(port, 10, 16)
		if err != nil || number == 0 {
			return Settings{}, fmt.Errorf("%s must be a numeric port between 1 and 65535", portEnv)
		}
		settings.HTTPAddr = net.JoinHostPort("0.0.0.0", strconv.FormatUint(number, 10))
	}
	settings.WebRoot, _ = lookup(webRootEnv)

	if level, present := lookup(logLevelEnv); present {
		if err := settings.LogLevel.UnmarshalText([]byte(level)); err != nil {
			return Settings{}, fmt.Errorf("%s must be a valid slog level", logLevelEnv)
		}
	}

	database, err := loadDatabase(lookup, mode == productionMode)
	if err != nil {
		return Settings{}, err
	}
	settings.Database = database
	auth, err := loadAuth(lookup)
	if err != nil {
		return Settings{}, err
	}
	if auth.Enabled && !database.Configured() {
		return Settings{}, fmt.Errorf("%s requires %s", authModeEnv, databaseURLEnv)
	}
	settings.Auth = auth
	settings.CheckoutSecret, err = loadCheckout(lookup, auth)
	if err != nil {
		return Settings{}, err
	}
	if mode == productionMode {
		if !auth.Secure {
			return Settings{}, fmt.Errorf("%s must be production in production app mode", authModeEnv)
		}
		if settings.CheckoutSecret == ([32]byte{}) {
			return Settings{}, fmt.Errorf("%s is required in production app mode", checkoutSecretEnv)
		}
		if settings.WebRoot == "" {
			return Settings{}, fmt.Errorf("%s is required in production app mode", webRootEnv)
		}
	}
	settings.ExchangeRateRefreshInterval, err = loadExchangeRateRefresh(lookup)
	if err != nil {
		return Settings{}, err
	}
	return settings, nil
}
