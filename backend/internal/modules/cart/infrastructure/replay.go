package infrastructure

import (
	"errors"
	"net/http"
	"time"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/cart"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/database"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/database/dbgen"
)

const retention = 24 * time.Hour

func (t *transaction) replayScope() database.Replay {
	return database.Replay{Buyer: t.buyer, Key: uuid(t.mutation.Key),
		Operation: dbgen.IdempotencyOperation(t.mutation.Action), Retention: retention}
}

func (t *transaction) Claim() (*cart.Outcome, error) {
	if t.mutation.Key == "" {
		return nil, nil
	}
	outcome, err := database.ClaimReplay[cart.Outcome](t.ctx, t.q, t.replayScope(), t.mutation.Items)
	if errors.Is(err, database.ErrReplayConflict) {
		return nil, cart.ErrConflict
	}
	if errors.Is(err, database.ErrReplayExpired) {
		return nil, cart.ErrExpired
	}
	return outcome, err
}

func (t *transaction) Complete(outcome cart.Outcome) error {
	if t.mutation.Key == "" {
		return nil
	}
	status := int32(http.StatusOK)
	if outcome.Failure != "" {
		status = http.StatusConflict
	}
	return database.CompleteReplay(t.ctx, t.q, t.replayScope(), status, outcome)
}
