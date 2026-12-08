package main

import (
	"time"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/cart/application"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/cart/infrastructure"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/cart/transport"
	auth "github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/identity/transport"
	"github.com/jackc/pgx/v5/pgxpool"
)

func newCart(pool *pgxpool.Pool, identity *auth.Handler, timeout time.Duration) *transport.Handler {
	timeout = min(timeout, marketplaceRequestTimeout)
	if pool == nil {
		return transport.New(nil, identity, timeout)
	}
	return transport.New(application.New(infrastructure.New(pool, timeout)), identity, timeout)
}
