package identity

import (
	"crypto/sha256"
	"errors"
	"regexp"
	"strings"
	"time"
	"unicode"
	"unicode/utf8"
)

const (
	MaxEmailLength = 254
	MaxDisplayName = 100
	MinPassword    = 15
	MaxPassword    = 128
)

var (
	ErrValidation   = errors.New("invalid identity input")
	ErrCredentials  = errors.New("invalid credentials")
	ErrRegistration = errors.New("registration failed")
	ErrSession      = errors.New("authentication required")
	ErrLimited      = errors.New("authentication temporarily limited")
	ErrUnavailable  = errors.New("authentication store unavailable")
	emailPattern    = regexp.MustCompile("^[a-z0-9!#$%&'*+/=?^_\x60{|}~-]+(?:\\.[a-z0-9!#$%&'*+/=?^_\x60{|}~-]+)*@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$")
)

type User struct {
	ID, Email, DisplayName string
}

type Credentials struct {
	UserID, PasswordHash string
	Active               bool
}

type Digest = [sha256.Size]byte

type Session struct {
	User       User
	ExpiresAt  time.Time
	CSRFDigest Digest
}

type Access struct {
	Session
	Token, CSRF string
}

func Email(input string) (string, bool) {
	value := strings.TrimSpace(input)
	if len(value) > MaxEmailLength || strings.IndexFunc(value, func(r rune) bool { return r > unicode.MaxASCII }) >= 0 {
		return "", false
	}
	value = strings.ToLower(value)
	local, _, _ := strings.Cut(value, "@")
	return value, len(local) <= 64 && emailPattern.MatchString(value)
}

func DisplayName(input string) (string, bool) {
	value := strings.TrimSpace(input)
	return value, value != "" && utf8.ValidString(value) && utf8.RuneCountInString(value) <= MaxDisplayName &&
		strings.IndexFunc(value, unicode.IsControl) < 0
}

func ValidPassword(value string) bool {
	if len(value) > MaxPassword*utf8.UTFMax || !utf8.ValidString(value) {
		return false
	}
	length := utf8.RuneCountInString(value)
	return length >= MinPassword && length <= MaxPassword
}
