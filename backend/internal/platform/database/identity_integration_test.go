//go:build integration

package database_test

import (
	"context"
	"crypto/rand"
	"errors"
	"sync"
	"testing"
	"time"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/identity"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/identity/application"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/identity/infrastructure"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/tooling/dbverify"
)

func TestIdentityRegistrationAndIndependentSessions(t *testing.T) {
	owner := testDatabase(t, 3*time.Second)
	runtime := openIntegrationPool(t, dbverify.TestRuntimeURLEnv, 3*time.Second, 4)
	var secret identity.Digest
	if _, err := rand.Read(secret[:]); err != nil {
		t.Fatal(err)
	}
	service, err := application.New(infrastructure.New(runtime, 3*time.Second), secret,
		application.Limits{IP: 50, Account: 20, Concurrent: 4, Entries: 100, Window: time.Minute})
	if err != nil {
		t.Fatal(err)
	}
	ctx, cancel := context.WithTimeout(t.Context(), 15*time.Second)
	defer cancel()

	const email = "identity-integration@example.invalid"
	const password = "  Long 雪❄️ password  "
	var attempts sync.WaitGroup
	statuses := make(chan error, 2)
	for range 2 {
		attempts.Go(func() {
			_, err := service.Register(ctx, " IDENTITY-INTEGRATION@example.invalid ", "  Käufer 雪  ", password, "127.0.0.1", "")
			statuses <- err
		})
	}
	attempts.Wait()
	close(statuses)
	var success, duplicate int
	for err := range statuses {
		switch {
		case err == nil:
			success++
		case errors.Is(err, identity.ErrRegistration):
			duplicate++
		default:
			t.Fatalf("unexpected registration error: %v", err)
		}
	}
	if success != 1 || duplicate != 1 {
		t.Fatalf("successful=%d duplicate=%d", success, duplicate)
	}
	var users, sessions int
	err = owner.QueryRow(ctx, `SELECT count(DISTINCT u.id), count(s.id)
   FROM users u JOIN sessions s ON s.user_id = u.id WHERE u.email = $1`, email).Scan(&users, &sessions)
	if err != nil || users != 1 || sessions != 1 {
		t.Fatal("registration did not commit exactly one buyer and session")
	}
	if _, err := service.Login(ctx, email, "Long 雪❄️ password", "127.0.0.1", ""); !errors.Is(err, identity.ErrCredentials) {
		t.Fatal("login accepted a password with spaces removed")
	}
	if _, err := service.Login(ctx, "missing@example.invalid", password, "127.0.0.1", ""); !errors.Is(err, identity.ErrCredentials) {
		t.Fatal("missing account did not return the same credential error")
	}
	first, err := service.Login(ctx, email, password, "127.0.0.1", "")
	if err != nil {
		t.Fatal(err)
	}
	if first.User.DisplayName != "Käufer 雪" || first.User.Email != email {
		t.Fatal("incorrect public identity")
	}
	remaining := time.Until(first.ExpiresAt)
	if remaining < 7*24*time.Hour-time.Minute || remaining > 7*24*time.Hour {
		t.Fatal("incorrect expiry")
	}
	other, err := service.Login(ctx, email, password, "127.0.0.1", "")
	if err != nil {
		t.Fatal(err)
	}
	replacement, err := service.Login(ctx, email, password, "127.0.0.1", first.Token)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := service.Authenticate(ctx, first.Token); !errors.Is(err, identity.ErrSession) {
		t.Fatal("prior browser session was not revoked")
	}
	for _, active := range []identity.Access{other, replacement} {
		restored, err := service.Authenticate(ctx, active.Token)
		if err != nil || restored.CSRF != active.CSRF || restored.User != active.User || !application.ValidCSRF(restored.Session, active.CSRF) {
			t.Fatal("session or CSRF recovery failed")
		}
	}
	if application.ValidCSRF(other.Session, replacement.CSRF) {
		t.Fatal("another session's CSRF token was accepted")
	}
	if err := service.Logout(ctx, replacement.Token); err != nil {
		t.Fatal(err)
	}
	if _, err := service.Authenticate(ctx, replacement.Token); !errors.Is(err, identity.ErrSession) {
		t.Fatal("logout did not revoke session")
	}
	if _, err := service.Authenticate(ctx, other.Token); err != nil {
		t.Fatal("logout revoked an independent session")
	}
	if _, err := owner.Exec(ctx, "UPDATE users SET status = 'INACTIVE' WHERE email = $1", email); err != nil {
		t.Fatal(err)
	}
	if _, err := service.Login(ctx, email, password, "127.0.0.1", ""); !errors.Is(err, identity.ErrCredentials) {
		t.Fatal("inactive account logged in")
	}
	if _, err := service.Authenticate(ctx, other.Token); !errors.Is(err, identity.ErrSession) {
		t.Fatal("inactive account session was accepted")
	}
	if _, err := owner.Exec(ctx, `WITH active AS (UPDATE users SET status = 'ACTIVE' WHERE email = $1 RETURNING id)
  UPDATE sessions SET created_at=created_at-interval '8 days', expires_at=expires_at-interval '8 days'
  WHERE user_id IN (SELECT id FROM active) AND revoked_at IS NULL`, email); err != nil {
		t.Fatal(err)
	}
	if _, err := service.Authenticate(ctx, other.Token); !errors.Is(err, identity.ErrSession) {
		t.Fatal("expired session was accepted")
	}
}
