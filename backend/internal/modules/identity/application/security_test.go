package application

import (
	"errors"
	"strings"
	"testing"
	"time"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/identity"
)

func TestPasswordSaltAndExactContents(t *testing.T) {
	const password = "  cafe\u0301 🚀 valid  "
	first, err := hashPassword(password)
	if err != nil {
		t.Fatal(err)
	}
	second, err := hashPassword(password)
	if err != nil {
		t.Fatal(err)
	}

	if first == second || !strings.HasPrefix(first, hashPrefix) || !verifyPassword(password, first) {
		t.Fatal("password does not authenticate with a randomly salted Argon2id hash")
	}
	for _, wrong := range []string{strings.TrimSpace(password), "  café 🚀 valid  "} {
		if verifyPassword(wrong, first) {
			t.Fatal("a different password was accepted")
		}
	}
}

func TestRateLimitExpiresAndBoundsIdentifiers(t *testing.T) {
	l := newLimiter(Limits{IP: 3, Account: 2, Concurrent: 1, Entries: 4, Window: time.Minute})
	now := time.Now()

	if !l.allow(now, "address", "account") || !l.allow(now, "address", "account") || l.allow(now, "address", "account") {
		t.Fatal("wrong account attempt limit")
	}
	if l.allow(now, "address", "other") {
		t.Fatal("IP attempt limit did not apply across accounts")
	}
	if !l.allow(now, "other", "another") || l.allow(now, "overflow", "new") {
		t.Fatal("identifier bound did not apply")
	}
	if !l.allow(now.Add(time.Minute), "overflow", "new") {
		t.Fatal("expired rate window still blocks attempts")
	}
}

func TestPasswordWorkConcurrencyLimit(t *testing.T) {
	service := &Service{limits: newLimiter(Limits{
		IP: 10, Account: 10, Concurrent: 1, Entries: 20, Window: time.Minute,
	})}
	started, release, finished := make(chan struct{}), make(chan struct{}), make(chan error, 1)
	go func() {
		finished <- service.withHash(t.Context(), "first-ip", "first-account", func() error {
			close(started)
			<-release
			return nil
		})
	}()
	<-started
	err := service.withHash(t.Context(), "second-ip", "second-account", func() error {
		t.Error("overlapping work entered the hash slot")
		return nil
	})
	close(release)
	if !errors.Is(err, identity.ErrLimited) || <-finished != nil {
		t.Fatal("password work did not observe the concurrency limit")
	}
	if err := service.withHash(t.Context(), "second-ip", "second-account", func() error { return nil }); err != nil {
		t.Fatal("password work did not release its slot")
	}
}

func BenchmarkArgon2id(b *testing.B) {
	for b.Loop() {
		if _, err := hashPassword("representative test fixture"); err != nil {
			b.Fatal(err)
		}
	}
}
