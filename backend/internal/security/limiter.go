package security

import (
	"sync"
	"time"
)

// Limiter is a fixed-window in-memory rate limiter.
// ponytail: single-process memory only; use a shared store if the API scales out.
type Limiter struct {
	mu      sync.Mutex
	limit   int
	window  time.Duration
	now     func() time.Time
	buckets map[string]*bucket
	ops     int
}

type bucket struct {
	count int
	reset time.Time
}

// NewLimiter creates a limiter allowing limit requests per window per key.
func NewLimiter(limit int, window time.Duration) *Limiter {
	return &Limiter{
		limit:   limit,
		window:  window,
		now:     time.Now,
		buckets: make(map[string]*bucket),
	}
}

// Allow reports whether key may proceed and, if not, how long to wait.
func (l *Limiter) Allow(key string) (bool, time.Duration) {
	l.mu.Lock()
	defer l.mu.Unlock()
	l.gcLocked()

	b, ok := l.buckets[key]
	if !ok || !l.now().Before(b.reset) {
		l.buckets[key] = &bucket{count: 1, reset: l.now().Add(l.window)}
		return true, 0
	}
	if b.count >= l.limit {
		return false, b.reset.Sub(l.now())
	}
	b.count++
	return true, 0
}

// Blocked reports whether key has already reached the failure limit.
func (l *Limiter) Blocked(key string) (bool, time.Duration) {
	l.mu.Lock()
	defer l.mu.Unlock()
	l.gcLocked()

	b, ok := l.buckets[key]
	if !ok || !l.now().Before(b.reset) {
		return false, 0
	}
	if b.count >= l.limit {
		return true, b.reset.Sub(l.now())
	}
	return false, 0
}

// Record counts one failure for key without checking whether it is allowed.
func (l *Limiter) Record(key string) {
	l.mu.Lock()
	defer l.mu.Unlock()
	l.gcLocked()

	now := l.now()
	b, ok := l.buckets[key]
	if !ok || !now.Before(b.reset) {
		l.buckets[key] = &bucket{count: 1, reset: now.Add(l.window)}
		return
	}
	b.count++
}

func (l *Limiter) gcLocked() {
	l.ops++
	if l.ops%1024 != 0 {
		return
	}
	now := l.now()
	for k, b := range l.buckets {
		if !now.Before(b.reset) {
			delete(l.buckets, k)
		}
	}
}
