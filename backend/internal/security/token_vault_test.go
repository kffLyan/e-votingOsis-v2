package security

import "testing"

func TestTokenVaultRoundTrip(t *testing.T) {
	pepper := []byte("01234567890123456789012345678901")
	sealed, err := EncryptTokenForStorage(pepper, "ABC234")
	if err != nil {
		t.Fatalf("encrypt: %v", err)
	}
	if string(sealed) == "ABC234" {
		t.Fatal("ciphertext must not contain plaintext token")
	}
	got, err := DecryptTokenFromStorage(pepper, sealed)
	if err != nil {
		t.Fatalf("decrypt: %v", err)
	}
	if got != "ABC234" {
		t.Fatalf("got %q, want ABC234", got)
	}
}

func TestTokenVaultRejectsWrongPepperAndTampering(t *testing.T) {
	pepper := []byte("01234567890123456789012345678901")
	sealed, err := EncryptTokenForStorage(pepper, "XYZ789")
	if err != nil {
		t.Fatalf("encrypt: %v", err)
	}
	if _, err := DecryptTokenFromStorage([]byte("98765432109876543210987654321098"), sealed); err == nil {
		t.Fatal("expected decryption with wrong pepper to fail")
	}
	tampered := append([]byte(nil), sealed...)
	tampered[len(tampered)-1] ^= 0xff
	if _, err := DecryptTokenFromStorage(pepper, tampered); err == nil {
		t.Fatal("expected tampered ciphertext to fail")
	}
}
