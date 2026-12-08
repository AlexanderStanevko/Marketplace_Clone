package main

import (
	"time"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/checkout/application"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/checkout/infrastructure"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/checkout/transport"
	auth "github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/identity/transport"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/config"
	"github.com/jackc/pgx/v5/pgxpool"
)

func newCheckout(pool *pgxpool.Pool, identity *auth.Handler, settings config.Settings) *transport.Handler {
	timeout := min(settings.Database.QueryTimeout, marketplaceRequestTimeout)
	if pool == nil {
		return transport.New(nil, nil, identity, timeout)
	}
	store := infrastructure.New(pool, timeout)
	var purchases transport.Purchases
	if settings.CheckoutSecret != ([32]byte{}) {
		purchases = application.New(store, settings.CheckoutSecret, time.Now)
	}
	return transport.New(purchases, store, identity, timeout)
}
