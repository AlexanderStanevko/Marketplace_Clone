package main

import (
	"context"
	"fmt"
	"log/slog"
	"net"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	catalog "github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/catalog/infrastructure"
	productHTTP "github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/catalog/transport"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/config"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/database"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/database/dbgen"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/exchangerates"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/httpserver"
	"github.com/jackc/pgx/v5/pgxpool"
)

const (
	readHeaderTimeout = 5 * time.Second
	readTimeout       = 10 * time.Second
	writeTimeout      = 15 * time.Second
	idleTimeout       = 60 * time.Second
	shutdownTimeout   = 10 * time.Second
)

func main() {
	if err := run(); err != nil {
		slog.New(slog.NewJSONHandler(os.Stderr, nil)).Error("server failed", "error", err)
		os.Exit(1)
	}
}

func run() error {
	settings, err := config.Load()
	if err != nil {
		return fmt.Errorf("load settings: %w", err)
	}
	logger := slog.New(slog.NewJSONHandler(os.Stdout, &slog.HandlerOptions{Level: settings.LogLevel}))
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	var queries *dbgen.Queries
	var details productHTTP.DetailReader
	var pool *pgxpool.Pool
	if settings.Database.Configured() {
		pool, err = database.Open(ctx, settings.Database)
		if err != nil {
			return err
		}
		defer pool.Close()
		queries = dbgen.New(pool)
		details = catalog.NewDetails(pool)
		logger.Info("database connected")
	}
	auth, err := newIdentity(ctx, pool, settings)
	if err != nil {
		return err
	}
	cart := newCart(pool, auth, settings.Database.QueryTimeout)
	checkout := newCheckout(pool, auth, settings)
	rates := exchangerates.New(logger)

	var frontend http.Handler
	if settings.WebRoot != "" {
		root, err := os.OpenRoot(settings.WebRoot)
		if err != nil {
			return fmt.Errorf("could not open frontend build directory")
		}
		defer root.Close()
		frontend, err = httpserver.NewFrontend(root.FS())
		if err != nil {
			return err
		}
	}

	listener, err := net.Listen("tcp", settings.HTTPAddr)
	if err != nil {
		return fmt.Errorf("listen: %w", err)
	}
	server := &http.Server{
		Handler:           httpserver.NewRouterWithFrontend(logger, frontend, marketplaceRoutes(queries, details, settings.Database.QueryTimeout, logger), auth.Routes, cart.Routes, checkout.Routes, rates.Routes),
		ReadHeaderTimeout: readHeaderTimeout,
		ReadTimeout:       readTimeout,
		WriteTimeout:      writeTimeout,
		IdleTimeout:       idleTimeout,
	}

	refreshDone := make(chan struct{})
	go func() {
		defer close(refreshDone)
		rates.Run(ctx, settings.ExchangeRateRefreshInterval)
	}()
	logger.Info("server listening", "address", listener.Addr())
	err = serve(ctx, server, listener)
	stop()
	<-refreshDone
	if err != nil {
		return err
	}
	logger.Info("server stopped")
	return nil
}
