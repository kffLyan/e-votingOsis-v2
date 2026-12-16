// Package config loads runtime configuration from environment variables.
package config

import (
	"bufio"
	"errors"
	"fmt"
	"os"
	"strconv"
	"strings"
	"time"
)

// DBConfig holds MySQL connection settings.
type DBConfig struct {
	Host     string
	Port     string
	User     string
	Password string
	Name     string
}

// Config is the validated application configuration.
type Config struct {
	Env              string
	Addr             string
	DB               DBConfig
	AllowedOrigins   []string
	CookieSecure     bool
	TrustProxy       bool
	TokenPepper      []byte
	AdminSessionTTL  time.Duration
	BallotSessionTTL time.Duration
	UploadDir        string
}

// Production reports whether the app runs in production mode.
func (c Config) Production() bool {
	return c.Env == "production"
}

// loadDotEnv reads KEY=VALUE pairs from path if it exists, without overwriting
// variables already present in the process environment.
func loadDotEnv(path string) {
	f, err := os.Open(path)
	if err != nil {
		return
	}
	defer f.Close()

	scanner := bufio.NewScanner(f)
	for scanner.Scan() {
		line := strings.TrimSpace(scanner.Text())
		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}
		line = strings.TrimPrefix(line, "export ")
		k, v, ok := strings.Cut(line, "=")
		if !ok {
			continue
		}
		key := strings.TrimSpace(k)
		if key == "" {
			continue
		}
		if _, exists := os.LookupEnv(key); exists {
			continue
		}
		val := strings.TrimSpace(v)
		if len(val) >= 2 && ((val[0] == '"' && val[len(val)-1] == '"') || (val[0] == '\'' && val[len(val)-1] == '\'')) {
			val = val[1 : len(val)-1]
		}
		_ = os.Setenv(key, val)
	}
}

// Load reads configuration from the environment and validates it.
func Load() (Config, error) {
	loadDotEnv(".env")
	c := Config{
		Env:  getenv("APP_ENV", "development"),
		Addr: getenv("APP_ADDR", ":8080"),
		DB: DBConfig{
			Host:     getenv("DB_HOST", "127.0.0.1"),
			Port:     getenv("DB_PORT", "3306"),
			User:     getenv("DB_USER", "osis"),
			Password: os.Getenv("DB_PASSWORD"),
			Name:     getenv("DB_NAME", "osis_voting"),
		},
		UploadDir: getenv("UPLOAD_DIR", "./storage/uploads"),
	}

	if c.Env != "development" && c.Env != "production" {
		return Config{}, errors.New("APP_ENV must be development or production")
	}
	if c.DB.Password == "" {
		return Config{}, errors.New("DB_PASSWORD is required")
	}
	if c.DB.User == "" || c.DB.Name == "" {
		return Config{}, errors.New("DB_USER and DB_NAME are required")
	}

	origins := strings.TrimSpace(os.Getenv("CORS_ALLOWED_ORIGINS"))
	if origins == "" {
		if c.Production() {
			return Config{}, errors.New("CORS_ALLOWED_ORIGINS is required in production")
		}
		origins = "http://localhost:3000"
	}
	for _, origin := range strings.Split(origins, ",") {
		origin = strings.TrimRight(strings.TrimSpace(origin), "/")
		if origin != "" {
			c.AllowedOrigins = append(c.AllowedOrigins, origin)
		}
	}

	var err error
	c.CookieSecure, err = getbool("COOKIE_SECURE", c.Production())
	if err != nil {
		return Config{}, err
	}
	c.TrustProxy, err = getbool("TRUST_PROXY", false)
	if err != nil {
		return Config{}, err
	}

	pepper := os.Getenv("TOKEN_PEPPER")
	if len(pepper) < 32 {
		return Config{}, errors.New("TOKEN_PEPPER is required and must be at least 32 characters")
	}
	c.TokenPepper = []byte(pepper)

	if c.AdminSessionTTL, err = getduration("ADMIN_SESSION_TTL", 8*time.Hour); err != nil {
		return Config{}, err
	}
	if c.BallotSessionTTL, err = getduration("BALLOT_SESSION_TTL", 15*time.Minute); err != nil {
		return Config{}, err
	}
	if c.AdminSessionTTL < 5*time.Minute || c.AdminSessionTTL > 24*time.Hour {
		return Config{}, errors.New("ADMIN_SESSION_TTL must be between 5m and 24h")
	}
	if c.BallotSessionTTL < 2*time.Minute || c.BallotSessionTTL > 2*time.Hour {
		return Config{}, errors.New("BALLOT_SESSION_TTL must be between 2m and 2h")
	}

	return c, nil
}

func getenv(key, fallback string) string {
	if v := strings.TrimSpace(os.Getenv(key)); v != "" {
		return v
	}
	return fallback
}

func getbool(key string, fallback bool) (bool, error) {
	raw := strings.TrimSpace(os.Getenv(key))
	if raw == "" {
		return fallback, nil
	}
	v, err := strconv.ParseBool(raw)
	if err != nil {
		return false, fmt.Errorf("%s must be a boolean", key)
	}
	return v, nil
}

func getduration(key string, fallback time.Duration) (time.Duration, error) {
	raw := strings.TrimSpace(os.Getenv(key))
	if raw == "" {
		return fallback, nil
	}
	v, err := time.ParseDuration(raw)
	if err != nil {
		return 0, fmt.Errorf("%s must be a valid duration", key)
	}
	return v, nil
}
