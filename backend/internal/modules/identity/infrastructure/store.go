package infrastructure

import (
	"context"
	"errors"
	"time"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/identity"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/identity/application"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/database"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/database/dbgen"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Store struct {
	pool    *pgxpool.Pool
	queries *dbgen.Queries
	timeout time.Duration
}

func New(pool *pgxpool.Pool, timeout time.Duration) *Store {
	return &Store{pool: pool, queries: dbgen.New(pool), timeout: timeout}
}

func (s *Store) FindCredentials(ctx context.Context, email string) (identity.Credentials, error) {
	row, err := s.queries.FindBuyerCredentials(ctx, email)
	return identity.Credentials{UserID: row.UserID.String(), PasswordHash: row.PasswordHash, Active: row.Active}, matchError(err, identity.ErrCredentials)
}

func (s *Store) FindSession(ctx context.Context, token identity.Digest) (identity.Session, error) {
	row, err := s.queries.FindBuyerSession(ctx, token[:])
	if err != nil {
		return identity.Session{}, matchError(err, identity.ErrSession)
	}
	var digest identity.Digest
	if len(row.CSRFDigest) != len(digest) {
		return identity.Session{}, identity.ErrUnavailable
	}
	copy(digest[:], row.CSRFDigest)
	return identity.Session{
		User:      identity.User{ID: row.ID.String(), Email: row.Email, DisplayName: row.DisplayName},
		ExpiresAt: row.ExpiresAt.Time, CSRFDigest: digest,
	}, nil
}

func (s *Store) Start(ctx context.Context, input application.StartSession) (identity.Session, error) {
	var session identity.Session
	err := database.InTransaction(ctx, s.pool, s.timeout, func(ctx context.Context, tx dbgen.DBTX) error {
		q := dbgen.New(tx)
		id, err := buyerID(ctx, q, input)
		if err != nil {
			return err
		}
		row, err := q.StartBuyerSession(ctx, dbgen.StartBuyerSessionParams{
			BuyerID: id, TokenDigest: input.TokenDigest[:], CSRFDigest: input.CSRFDigest[:],
		})
		if err != nil {
			return err
		}
		if input.Previous != nil {
			if err := q.RevokeBuyerSession(ctx, input.Previous[:]); err != nil {
				return err
			}
		}
		session = identity.Session{
			User:      identity.User{ID: row.ID.String(), Email: row.Email, DisplayName: row.DisplayName},
			ExpiresAt: row.ExpiresAt.Time, CSRFDigest: input.CSRFDigest,
		}
		return nil
	})
	if errors.Is(err, identity.ErrRegistration) {
		return identity.Session{}, identity.ErrRegistration
	}
	return session, matchError(err, identity.ErrCredentials)
}

func buyerID(ctx context.Context, q *dbgen.Queries, input application.StartSession) (pgtype.UUID, error) {
	if input.UserID != "" {
		var id pgtype.UUID
		err := id.Scan(input.UserID)
		return id, err
	}
	id, err := q.RegisterBuyer(ctx, dbgen.RegisterBuyerParams{
		Email: input.Email, DisplayName: input.DisplayName, PasswordHash: input.PasswordHash,
	})
	var pg *pgconn.PgError
	if errors.As(err, &pg) && pg.Code == "23505" && pg.ConstraintName == "users_email_uq" {
		return pgtype.UUID{}, identity.ErrRegistration
	}
	return id, err
}

func (s *Store) Revoke(ctx context.Context, token identity.Digest) error {
	return matchError(s.queries.RevokeBuyerSession(ctx, token[:]), identity.ErrSession)
}

func matchError(err, absent error) error {
	switch {
	case err == nil:
		return nil
	case errors.Is(err, pgx.ErrNoRows):
		return absent
	default:
		return identity.ErrUnavailable
	}
}
