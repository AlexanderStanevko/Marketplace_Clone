package infrastructure

import (
	"bytes"
	"crypto/sha256"
	"encoding/json"
	"errors"
	"net/http"
	"time"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/cart"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/database/dbgen"
	"github.com/jackc/pgx/v5/pgtype"
)

const (
	retention     = 24 * time.Hour
	replayFormat  = 1
	maxReplaySize = 65536
)

type replayPayload struct {
	Format  int          `json:"format"`
	Outcome cart.Outcome `json:"outcome"`
}

func (t *transaction) Claim() (*cart.Outcome, error) {
	if t.mutation.Key == "" {
		return nil, nil
	}
	intent, err := json.Marshal(t.mutation.Items)
	if err != nil {
		return nil, err
	}
	digest := sha256.Sum256(intent)
	operation, key := dbgen.IdempotencyOperation(t.mutation.Action), uuid(t.mutation.Key)
	inserted, err := t.q.ClaimReplay(t.ctx, dbgen.ClaimReplayParams{
		Buyer: t.buyer, Operation: operation, ReplayKey: key, Digest: digest[:],
		Retention: pgtype.Interval{Microseconds: retention.Microseconds(), Valid: true},
	})
	if err != nil || inserted != 0 {
		return nil, err
	}
	record, err := t.q.ReadReplay(t.ctx, dbgen.ReadReplayParams{Buyer: t.buyer, Operation: operation, ReplayKey: key})
	if err != nil {
		return nil, err
	}
	if record.Expired {
		return nil, cart.ErrExpired
	}
	if !bytes.Equal(record.RequestHash, digest[:]) {
		return nil, cart.ErrConflict
	}
	var data replayPayload
	if record.ResponseStatus == nil || json.Unmarshal(record.ResponsePayload, &data) != nil || data.Format != replayFormat {
		return nil, errors.New("invalid cart replay record")
	}
	return &data.Outcome, nil
}

func (t *transaction) Complete(outcome cart.Outcome) error {
	if t.mutation.Key == "" {
		return nil
	}
	payload, err := json.Marshal(replayPayload{Format: replayFormat, Outcome: outcome})
	if err != nil {
		return err
	}
	if len(payload) > maxReplaySize {
		return errors.New("cart replay exceeds storage limit")
	}
	status := int32(http.StatusOK)
	if outcome.Failure != "" {
		status = http.StatusConflict
	}
	return t.q.CompleteReplay(t.ctx, dbgen.CompleteReplayParams{Status: &status, Payload: payload,
		Buyer: t.buyer, Operation: dbgen.IdempotencyOperation(t.mutation.Action), ReplayKey: uuid(t.mutation.Key),
	})
}
