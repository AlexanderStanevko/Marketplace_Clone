package config

import (
	"fmt"
	"time"
)

const (
	exchangeRateRefreshEnv     = "EXCHANGE_RATE_REFRESH_INTERVAL"
	defaultExchangeRateRefresh = time.Hour
	minExchangeRateRefresh     = time.Minute
	maxExchangeRateRefresh     = 24 * time.Hour
)

func loadExchangeRateRefresh(lookup func(string) (string, bool)) (time.Duration, error) {
	raw, present := lookup(exchangeRateRefreshEnv)
	if !present {
		return defaultExchangeRateRefresh, nil
	}
	interval, err := time.ParseDuration(raw)
	if err != nil || interval < minExchangeRateRefresh || interval > maxExchangeRateRefresh {
		return 0, fmt.Errorf("%s must be a duration between %s and %s", exchangeRateRefreshEnv, minExchangeRateRefresh, maxExchangeRateRefresh)
	}
	return interval, nil
}
