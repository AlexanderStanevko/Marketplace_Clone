package application

import (
	"crypto/rand"
	"crypto/subtle"
	"encoding/base64"
	"fmt"
	"strings"

	"golang.org/x/crypto/argon2"
)

const (
	memoryKiB   = 19 * 1024
	iterations  = 2
	parallelism = 1
	saltBytes   = 16
	keyBytes    = 32
)

// Only the approved cost profile is accepted. Stored values cannot choose a work factor.
var hashPrefix = fmt.Sprintf("$argon2id$v=%d$m=%d,t=%d,p=%d$", argon2.Version, memoryKiB, iterations, parallelism)

func hashPassword(password string) (string, error) {
	var salt [saltBytes]byte
	if _, err := rand.Read(salt[:]); err != nil {
		return "", err
	}
	key := passwordKey(password, salt[:])
	return hashPrefix + base64.RawStdEncoding.EncodeToString(salt[:]) + "$" + base64.RawStdEncoding.EncodeToString(key), nil
}

func verifyPassword(password, hash string) bool {
	encoded, prefix := strings.CutPrefix(hash, hashPrefix)
	salt, key, separated := strings.Cut(encoded, "$")
	saltValue, saltErr := base64.RawStdEncoding.Strict().DecodeString(salt)
	keyValue, keyErr := base64.RawStdEncoding.Strict().DecodeString(key)
	if !prefix || !separated || saltErr != nil || keyErr != nil || len(saltValue) != saltBytes || len(keyValue) != keyBytes {
		return false
	}
	return subtle.ConstantTimeCompare(passwordKey(password, saltValue), keyValue) == 1
}

func passwordKey(password string, salt []byte) []byte {
	return argon2.IDKey([]byte(password), salt, iterations, memoryKiB, parallelism, keyBytes)
}
