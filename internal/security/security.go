// Package security contains password hashing, token generation, and rate limiting.
package security

import (
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/base64"
	"encoding/hex"
	"errors"
	"fmt"
	"strings"
	"unicode"
	"unicode/utf8"

	"golang.org/x/crypto/argon2"
)

const (
	argonTime    = 3
	argonMemory  = 64 * 1024 // 64 MiB
	argonThreads = 2
	argonKeyLen  = 32
	argonSaltLen = 16

	// TokenAlphabet excludes ambiguous characters (I, O, 0, 1).
	// It has exactly 32 characters so masking random bytes with 31 is unbiased.
	TokenAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
	TokenLength   = 6
)

var (
	ErrInvalidHash    = errors.New("invalid password hash format")
	ErrWeakPassword   = errors.New("password does not meet policy")
	ErrInvalidEntropy = errors.New("invalid random source")
)

// ValidatePassword enforces the admin password policy: at least 12 characters,
// at least three character classes, and not equal to the username.
func ValidatePassword(password, username string) error {
	n := utf8.RuneCountInString(password)
	if n < 12 || len(password) > 256 {
		return fmt.Errorf("%w: minimal 12 karakter dan maksimal 256 byte", ErrWeakPassword)
	}
	if strings.EqualFold(strings.TrimSpace(password), strings.TrimSpace(username)) {
		return fmt.Errorf("%w: password tidak boleh sama dengan username", ErrWeakPassword)
	}
	var upper, lower, digit, symbol bool
	for _, r := range password {
		switch {
		case unicode.IsUpper(r):
			upper = true
		case unicode.IsLower(r):
			lower = true
		case unicode.IsDigit(r):
			digit = true
		case unicode.IsPunct(r) || unicode.IsSymbol(r):
			symbol = true
		}
	}
	classes := 0
	for _, ok := range []bool{upper, lower, digit, symbol} {
		if ok {
			classes++
		}
	}
	if classes < 3 {
		return fmt.Errorf("%w: gunakan kombinasi minimal 3 dari huruf besar, huruf kecil, angka, simbol", ErrWeakPassword)
	}
	return nil
}

// HashPassword hashes a password with Argon2id.
func HashPassword(password string) (string, error) {
	salt := make([]byte, argonSaltLen)
	if _, err := rand.Read(salt); err != nil {
		return "", fmt.Errorf("generate salt: %w", err)
	}
	hash := argon2.IDKey([]byte(password), salt, argonTime, argonMemory, argonThreads, argonKeyLen)
	b64 := base64.RawStdEncoding
	return fmt.Sprintf("$argon2id$v=%d$m=%d,t=%d,p=%d$%s$%s",
		argon2.Version, argonMemory, argonTime, argonThreads,
		b64.EncodeToString(salt), b64.EncodeToString(hash)), nil
}

// VerifyPassword checks a password against an encoded Argon2id hash.
func VerifyPassword(encoded, password string) (bool, error) {
	parts := strings.Split(encoded, "$")
	if len(parts) != 6 || parts[0] != "" || parts[1] != "argon2id" {
		return false, ErrInvalidHash
	}
	var version int
	if _, err := fmt.Sscanf(parts[2], "v=%d", &version); err != nil || version != argon2.Version {
		return false, ErrInvalidHash
	}
	var memory, iterations, threads uint32
	if _, err := fmt.Sscanf(parts[3], "m=%d,t=%d,p=%d", &memory, &iterations, &threads); err != nil {
		return false, ErrInvalidHash
	}
	if memory < 8*1024 || memory > 256*1024 || iterations < 1 || iterations > 10 || threads < 1 || threads > 16 {
		return false, ErrInvalidHash
	}
	b64 := base64.RawStdEncoding
	salt, err := b64.DecodeString(parts[4])
	if err != nil || len(salt) < 8 || len(salt) > 64 {
		return false, ErrInvalidHash
	}
	expected, err := b64.DecodeString(parts[5])
	if err != nil || len(expected) < 16 || len(expected) > 64 {
		return false, ErrInvalidHash
	}
	actual := argon2.IDKey([]byte(password), salt, iterations, memory, uint8(threads), uint32(len(expected)))
	if subtle.ConstantTimeCompare(actual, expected) != 1 {
		return false, nil
	}
	return true, nil
}

// GenerateToken returns a cryptographically random 6-character token.
func GenerateToken() (string, error) {
	buf := make([]byte, TokenLength)
	if _, err := rand.Read(buf); err != nil {
		return "", fmt.Errorf("generate token: %w", err)
	}
	out := make([]byte, TokenLength)
	for i, b := range buf {
		out[i] = TokenAlphabet[int(b)&31]
	}
	return string(out), nil
}

// NormalizeToken uppercases a token, trims spaces/hyphens, and validates format.
func NormalizeToken(raw string) (string, bool) {
	var b strings.Builder
	for _, r := range raw {
		switch {
		case r == ' ' || r == '-' || r == '\t':
			continue
		case r >= 'a' && r <= 'z':
			r -= 'a' - 'A'
		}
		if (r < 'A' || r > 'Z') && (r < '0' || r > '9') {
			return "", false
		}
		b.WriteRune(r)
		if b.Len() > TokenLength {
			return "", false
		}
	}
	if b.Len() != TokenLength {
		return "", false
	}
	return b.String(), true
}

// HashToken returns HMAC-SHA256(pepper, normalizedToken).
func HashToken(pepper []byte, normalizedToken string) []byte {
	mac := hmac.New(sha256.New, pepper)
	mac.Write([]byte(normalizedToken))
	return mac.Sum(nil)
}

// HashSessionToken returns SHA-256(rawSessionToken).
func HashSessionToken(raw string) []byte {
	sum := sha256.Sum256([]byte(raw))
	return sum[:]
}

// RandomToken returns a URL-safe random string of nBytes entropy.
func RandomToken(nBytes int) (string, error) {
	buf := make([]byte, nBytes)
	if _, err := rand.Read(buf); err != nil {
		return "", fmt.Errorf("generate random token: %w", err)
	}
	return base64.RawURLEncoding.EncodeToString(buf), nil
}

// RandomHex returns a lowercase hex string of nBytes randomness.
func RandomHex(nBytes int) (string, error) {
	buf := make([]byte, nBytes)
	if _, err := rand.Read(buf); err != nil {
		return "", fmt.Errorf("generate random hex: %w", err)
	}
	return hex.EncodeToString(buf), nil
}

// ConstantTimeEqual compares two strings in constant time.
func ConstantTimeEqual(a, b string) bool {
	if len(a) != len(b) {
		return false
	}
	return subtle.ConstantTimeCompare([]byte(a), []byte(b)) == 1
}
