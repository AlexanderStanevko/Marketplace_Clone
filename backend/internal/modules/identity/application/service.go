package application

import (
	"context"
	"crypto/sha256"
	"errors"
	"time"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/identity"
)

type Store interface {
	FindCredentials(context.Context, string) (identity.Credentials, error)
	FindSession(context.Context, identity.Digest) (identity.Session, error)
	Revoke(context.Context, identity.Digest) error
	Start(context.Context, StartSession) (identity.Session, error)
}

type StartSession struct {
	UserID, Email, DisplayName, PasswordHash string
	TokenDigest, CSRFDigest                  identity.Digest
	Previous                                 *identity.Digest
}

type Service struct {
	store      Store
	csrfSecret identity.Digest
	dummyHash  string
	limits     *limiter
}

func New(store Store, secret identity.Digest, limits Limits) (*Service, error) {
	dummy, err := hashPassword("")
	if err != nil {
		return nil, err
	}
	return &Service{store: store, csrfSecret: secret, dummyHash: dummy, limits: newLimiter(limits)}, nil
}

func (s *Service) Register(ctx context.Context, email, name, password, ip, previous string) (identity.Access, error) {
	email, emailOK := identity.Email(email)
	name, nameOK := identity.DisplayName(name)
	if !emailOK || !nameOK || !identity.ValidPassword(password) {
		return identity.Access{}, identity.ErrValidation
	}
	err := s.withHash(ctx, ip, email, func() error {
		var err error
		password, err = hashPassword(password)
		return err
	})
	if err != nil {
		return identity.Access{}, err
	}
	return s.start(ctx, previous, StartSession{Email: email, DisplayName: name, PasswordHash: password})
}

func (s *Service) Login(ctx context.Context, email, password, ip, previous string) (identity.Access, error) {
	email, ok := identity.Email(email)
	if !ok || !identity.ValidPassword(password) {
		return identity.Access{}, identity.ErrValidation
	}
	var credentials identity.Credentials
	err := s.withHash(ctx, ip, email, func() error {
		var err error
		credentials, err = s.store.FindCredentials(ctx, email)
		if err != nil && !errors.Is(err, identity.ErrCredentials) {
			return err
		}
		hash := s.dummyHash
		if credentials.PasswordHash != "" {
			hash = credentials.PasswordHash
		}
		if !verifyPassword(password, hash) || !credentials.Active {
			return identity.ErrCredentials
		}
		return nil
	})
	if err != nil {
		return identity.Access{}, err
	}
	return s.start(ctx, previous, StartSession{UserID: credentials.UserID})
}

func (s *Service) withHash(ctx context.Context, ip, email string, work func() error) error {
	if !s.limits.allow(time.Now(), ip, email) {
		return identity.ErrLimited
	}
	select {
	case s.limits.hashes <- struct{}{}:
		defer func() { <-s.limits.hashes }()
	default:
		return identity.ErrLimited
	}
	if err := ctx.Err(); err != nil {
		return err
	}
	return work()
}

func (s *Service) start(ctx context.Context, previous string, input StartSession) (identity.Access, error) {
	token, err := newSession()
	if err != nil {
		return identity.Access{}, err
	}
	csrf := s.csrf(token)
	input.TokenDigest = sha256.Sum256(token)
	input.CSRFDigest = sha256.Sum256([]byte(csrf))
	if prior, ok := decodeToken(previous); ok {
		digest := sha256.Sum256(prior)
		input.Previous = &digest
	}
	session, err := s.store.Start(ctx, input)
	if err != nil {
		return identity.Access{}, err
	}
	return identity.Access{Session: session, Token: tokenEncoding.EncodeToString(token), CSRF: csrf}, nil
}
