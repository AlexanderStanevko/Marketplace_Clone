package database

import (
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/json"
	"errors"
	"time"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/database/dbgen"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
)

const (
	replayFormat  = 1
	maxReplaySize = 65536
)

var (
	ErrReplayConflict = errors.New("idempotency conflict")
	ErrReplayExpired  = errors.New("idempotency expired")
)

type Replay struct {
	Buyer, Key pgtype.UUID
	Operation  dbgen.IdempotencyOperation
	Retention  time.Duration
}

type replayPayload[T any] struct {
	Format  int `json:"format"`
	Outcome *T  `json:"outcome"`
}

func ClaimReplay[T any](ctx context.Context, q *dbgen.Queries, scope Replay, payload any) (*T, error) {
	intent, err := json.Marshal(payload)
	if err != nil {
		return nil, err
	}
	digest := sha256.Sum256(intent)
	inserted, err := q.ClaimReplay(ctx, dbgen.ClaimReplayParams{
		Buyer: scope.Buyer, Operation: scope.Operation, ReplayKey: scope.Key, Digest: digest[:],
		Retention: pgtype.Interval{Microseconds: scope.Retention.Microseconds(), Valid: true},
	})
	if err != nil || inserted != 0 {
		return nil, err
	}
	record, err := q.ReadReplay(ctx, dbgen.ReadReplayParams{Buyer: scope.Buyer, Operation: scope.Operation, ReplayKey: scope.Key})
	if errors.Is(err, pgx.ErrNoRows) || record.Expired {
		return nil, ErrReplayExpired
	}
	if err != nil {
		return nil, err
	}
	if !bytes.Equal(record.RequestHash, digest[:]) {
		return nil, ErrReplayConflict
	}
	return decodeReplay[T](record.ResponseStatus, record.ResponsePayload)
}

func decodeReplay[T any](status *int32, payload []byte) (*T, error) {
	var data replayPayload[T]
	if status == nil || json.Unmarshal(payload, &data) != nil || data.Format != replayFormat || data.Outcome == nil {
		return nil, errors.New("invalid idempotency record")
	}
	return data.Outcome, nil
}

func CompleteReplay[T any](ctx context.Context, q *dbgen.Queries, scope Replay, status int32, outcome T) error {
	payload, err := json.Marshal(replayPayload[T]{Format: replayFormat, Outcome: &outcome})
	if err != nil {
		return err
	}
	if len(payload) > maxReplaySize {
		return errors.New("idempotency response exceeds storage limit")
	}
	return q.CompleteReplay(ctx, dbgen.CompleteReplayParams{Status: &status, Payload: payload,
		Buyer: scope.Buyer, Operation: scope.Operation, ReplayKey: scope.Key})
}
