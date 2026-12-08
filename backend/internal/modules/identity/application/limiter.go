package application

import (
	"crypto/sha256"
	"sync"
	"time"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/identity"
)

type Limits struct {
	IP, Account, Concurrent, Entries int
	Window                           time.Duration
}

type limiter struct {
	policy Limits
	hashes chan struct{}
	mu     sync.Mutex
	until  time.Time
	hits   map[identity.Digest]int
}

func newLimiter(policy Limits) *limiter {
	return &limiter{policy: policy, hashes: make(chan struct{}, policy.Concurrent), hits: make(map[identity.Digest]int)}
}

func (l *limiter) allow(now time.Time, ip, email string) bool {
	l.mu.Lock()
	defer l.mu.Unlock()
	if !now.Before(l.until) {
		clear(l.hits)
		l.until = now.Add(l.policy.Window)
	}
	ipKey := sha256.Sum256([]byte("ip:" + ip))
	if !l.record(ipKey, l.policy.IP) {
		return false
	}
	return l.record(sha256.Sum256([]byte("email:"+email)), l.policy.Account)
}

func (l *limiter) record(key identity.Digest, maximum int) bool {
	count, found := l.hits[key]
	if count >= maximum || (!found && len(l.hits) >= l.policy.Entries) {
		return false
	}
	l.hits[key] = count + 1
	return true
}
