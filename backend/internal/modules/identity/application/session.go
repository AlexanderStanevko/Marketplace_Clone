package application

import (
	"context"
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/base64"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/identity"
)

const (
	tokenBytes  = 32
	csrfPurpose = "marketplace/session-csrf/v1\x00"
)

var tokenEncoding = base64.RawURLEncoding.Strict()

func decodeToken(value string) ([]byte, bool) {
	if len(value) != tokenEncoding.EncodedLen(tokenBytes) {
		return nil, false
	}
	token, err := tokenEncoding.DecodeString(value)
	return token, err == nil && len(token) == tokenBytes && tokenEncoding.EncodeToString(token) == value
}

func (s *Service) csrf(token []byte) string {
	mac := hmac.New(sha256.New, s.csrfSecret[:])
	mac.Write([]byte(csrfPurpose))
	mac.Write(token)
	return tokenEncoding.EncodeToString(mac.Sum(nil))
}

func newSession() ([]byte, error) {
	var token [tokenBytes]byte
	_, err := rand.Read(token[:])
	return token[:], err
}

func (s *Service) Authenticate(ctx context.Context, cookie string) (identity.Access, error) {
	token, ok := decodeToken(cookie)
	if !ok {
		return identity.Access{}, identity.ErrSession
	}
	session, err := s.store.FindSession(ctx, sha256.Sum256(token))
	if err != nil {
		return identity.Access{}, err
	}
	csrf := s.csrf(token)
	if !ValidCSRF(session, csrf) {
		return identity.Access{}, identity.ErrSession
	}
	return identity.Access{Session: session, CSRF: csrf}, nil
}

func ValidCSRF(session identity.Session, value string) bool {
	if _, ok := decodeToken(value); !ok {
		return false
	}
	digest := sha256.Sum256([]byte(value))
	return subtle.ConstantTimeCompare(digest[:], session.CSRFDigest[:]) == 1
}

func (s *Service) Logout(ctx context.Context, cookie string) error {
	token, ok := decodeToken(cookie)
	if !ok {
		return identity.ErrSession
	}
	return s.store.Revoke(ctx, sha256.Sum256(token))
}
