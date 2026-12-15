package security

import (
	"strings"
	"testing"
	"time"
)

func TestGenerateAndNormalizeToken(t *testing.T) {
	seen := make(map[string]bool)
	for i := 0; i < 200; i++ {
		token, err := GenerateToken()
		if err != nil {
			t.Fatal(err)
		}
		if len(token) != TokenLength {
			t.Fatalf("token length = %d", len(token))
		}
		for _, r := range token {
			if !strings.ContainsRune(TokenAlphabet, r) {
				t.Fatalf("token %q contains unexpected rune %q", token, r)
			}
		}
		if seen[token] {
			t.Fatalf("duplicate token generated: %s", token)
		}
		seen[token] = true

		normalized, ok := NormalizeToken(strings.ToLower(token[:3]) + "-" + token[3:])
		if !ok || normalized != token {
			t.Fatalf("NormalizeToken(%q) = %q, %v; want %q", token, normalized, ok, token)
		}
	}
	if _, ok := NormalizeToken("ABC12"); ok {
		t.Fatal("short token accepted")
	}
	if _, ok := NormalizeToken("ABC12!"); ok {
		t.Fatal("invalid character accepted")
	}
}

func TestTokenHashUsesPepper(t *testing.T) {
	a := HashToken([]byte("pepper-a"), "7K29AI")
	b := HashToken([]byte("pepper-a"), "7K29AI")
	c := HashToken([]byte("pepper-b"), "7K29AI")
	if string(a) != string(b) {
		t.Fatal("hash is not deterministic")
	}
	if string(a) == string(c) {
		t.Fatal("hash does not depend on pepper")
	}
	if len(a) != 32 {
		t.Fatalf("hash length = %d", len(a))
	}
}

func TestPasswordHashAndVerify(t *testing.T) {
	const pw = "Rahasia-Sekali-2026!"
	encoded, err := HashPassword(pw)
	if err != nil {
		t.Fatal(err)
	}
	if !strings.HasPrefix(encoded, "$argon2id$") {
		t.Fatalf("unexpected hash format: %s", encoded)
	}
	ok, err := VerifyPassword(encoded, pw)
	if err != nil || !ok {
		t.Fatalf("correct password rejected: ok=%v err=%v", ok, err)
	}
	ok, err = VerifyPassword(encoded, pw+"x")
	if err != nil || ok {
		t.Fatalf("wrong password accepted: ok=%v err=%v", ok, err)
	}
	if _, err := VerifyPassword("not-a-hash", pw); err == nil {
		t.Fatal("malformed hash accepted")
	}
}

func TestValidatePassword(t *testing.T) {
	if err := ValidatePassword("Pendek-1", "admin"); err == nil {
		t.Fatal("weak password accepted")
	}
	if err := ValidatePassword("Admin-Panitia-2026", "admin"); err != nil {
		t.Fatalf("valid password rejected: %v", err)
	}
	if err := ValidatePassword("alllowercaseletters", "admin"); err == nil {
		t.Fatal("single-class password accepted")
	}
}

func TestLimiter(t *testing.T) {
	l := NewLimiter(2, time.Minute)
	now := time.Unix(1000, 0)
	l.now = func() time.Time { return now }

	for i := 0; i < 2; i++ {
		if ok, _ := l.Allow("ip"); !ok {
			t.Fatalf("request %d unexpectedly blocked", i)
		}
	}
	ok, retry := l.Allow("ip")
	if ok || retry <= 0 {
		t.Fatalf("third request should be blocked with retry delay, got ok=%v retry=%v", ok, retry)
	}
	now = now.Add(time.Minute + time.Second)
	if ok, _ := l.Allow("ip"); !ok {
		t.Fatal("request after window should be allowed")
	}

	failures := NewLimiter(2, time.Minute)
	now = time.Unix(2000, 0)
	failures.now = func() time.Time { return now }
	failures.Record("ip")
	if blocked, _ := failures.Blocked("ip"); blocked {
		t.Fatal("blocked before reaching failure limit")
	}
	failures.Record("ip")
	if blocked, retry := failures.Blocked("ip"); !blocked || retry <= 0 {
		t.Fatalf("expected blocked after 2 failures, got blocked=%v retry=%v", blocked, retry)
	}
	now = now.Add(time.Minute + time.Second)
	if blocked, _ := failures.Blocked("ip"); blocked {
		t.Fatal("still blocked after failure window expired")
	}
}
