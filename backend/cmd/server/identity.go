package main

import (
	"context"
	"errors"
	"fmt"
	"time"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/identity"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/identity/application"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/identity/infrastructure"
	identityHTTP "github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/identity/transport"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/config"
	"github.com/jackc/pgx/v5/pgxpool"
)

const (
	authWindow      = 15 * time.Minute
	authRateEntries = 8192
)

func newIdentity(ctx context.Context, pool *pgxpool.Pool, settings config.Settings) (*identityHTTP.Handler, error) {
	policy := settings.Auth
	timeout := min(settings.Database.QueryTimeout, marketplaceRequestTimeout)
	if !policy.Enabled {
		return identityHTTP.New(nil, "", false, timeout), nil
	}
	store := infrastructure.New(pool, timeout)
	probe, cancel := context.WithTimeout(ctx, timeout)
	defer cancel()
	if _, err := store.FindCredentials(probe, ""); !errors.Is(err, identity.ErrCredentials) {
		return nil, fmt.Errorf("authentication database access unavailable; verify migration and grants")
	}
	service, err := application.New(store, policy.Secret, application.Limits{
		IP: policy.IPLimit, Account: policy.AccountLimit, Concurrent: policy.Concurrent, Entries: authRateEntries, Window: authWindow,
	})
	if err != nil {
		return nil, fmt.Errorf("initialize authentication: %w", err)
	}
	return identityHTTP.New(service, policy.Origin, policy.Secure, timeout), nil
}
