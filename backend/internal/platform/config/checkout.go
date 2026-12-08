package config

import (
	"encoding/base64"
	"fmt"
)

const checkoutSecretEnv = "CHECKOUT_QUOTE_SECRET"

func loadCheckout(lookup func(string) (string, bool), auth Auth) ([32]byte, error) {
	var key [32]byte
	value, _ := lookup(checkoutSecretEnv)
	if value == "" {
		return key, nil
	}
	data, err := base64.RawURLEncoding.Strict().DecodeString(value)
	if err != nil || len(data) != len(key) || base64.RawURLEncoding.EncodeToString(data) != value {
		return key, fmt.Errorf("%s requires 32 random bytes encoded as unpadded URL-safe base64", checkoutSecretEnv)
	}
	copy(key[:], data)
	if !auth.Enabled || key == ([32]byte{}) || key == auth.Secret {
		return [32]byte{}, fmt.Errorf("%s requires enabled authentication and an independent nonzero key", checkoutSecretEnv)
	}
	return key, nil
}
