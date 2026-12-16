package security

import (
	"crypto/aes"
	"crypto/cipher"
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"errors"
	"fmt"
)

const tokenVaultLabel = "osis-voting:token-vault:v1"

func deriveTokenVaultKey(pepper []byte) [32]byte {
	mac := hmac.New(sha256.New, pepper)
	mac.Write([]byte(tokenVaultLabel))
	var key [32]byte
	copy(key[:], mac.Sum(nil))
	return key
}

// EncryptTokenForStorage encrypts a plaintext voting PIN with AES-256-GCM.
// The returned bytes are nonce || ciphertext and are safe to store in the DB.
func EncryptTokenForStorage(pepper []byte, token string) ([]byte, error) {
	if len(pepper) == 0 {
		return nil, errors.New("token pepper is required")
	}
	key := deriveTokenVaultKey(pepper)
	block, err := aes.NewCipher(key[:])
	if err != nil {
		return nil, err
	}
	gcm, err := cipher.NewGCM(block)
	if err != nil {
		return nil, err
	}
	nonce := make([]byte, gcm.NonceSize())
	if _, err := rand.Read(nonce); err != nil {
		return nil, fmt.Errorf("generate token nonce: %w", err)
	}
	return gcm.Seal(nonce, nonce, []byte(token), nil), nil
}

// DecryptTokenFromStorage reverses EncryptTokenForStorage.
func DecryptTokenFromStorage(pepper, sealed []byte) (string, error) {
	if len(pepper) == 0 {
		return "", errors.New("token pepper is required")
	}
	key := deriveTokenVaultKey(pepper)
	block, err := aes.NewCipher(key[:])
	if err != nil {
		return "", err
	}
	gcm, err := cipher.NewGCM(block)
	if err != nil {
		return "", err
	}
	if len(sealed) < gcm.NonceSize()+gcm.Overhead() {
		return "", errors.New("invalid encrypted token payload")
	}
	nonce, ciphertext := sealed[:gcm.NonceSize()], sealed[gcm.NonceSize():]
	plaintext, err := gcm.Open(nil, nonce, ciphertext, nil)
	if err != nil {
		return "", fmt.Errorf("decrypt token: %w", err)
	}
	return string(plaintext), nil
}
