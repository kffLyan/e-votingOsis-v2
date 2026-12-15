package main

import (
	"context"
	"database/sql"
	"errors"
	"flag"
	"fmt"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"regexp"
	"strings"
	"syscall"
	"time"

	"github.com/go-sql-driver/mysql"

	"github.com/kffLyan/e-votingOsis-v2/backend/internal/config"
	"github.com/kffLyan/e-votingOsis-v2/backend/internal/database"
	"github.com/kffLyan/e-votingOsis-v2/backend/internal/security"
	"github.com/kffLyan/e-votingOsis-v2/backend/internal/server"
)

var adminUsernameRe = regexp.MustCompile(`^[a-z0-9._-]{3,32}$`)

func main() {
	if err := run(os.Args[1:]); err != nil {
		fmt.Fprintln(os.Stderr, "error:", err)
		os.Exit(1)
	}
}

func run(args []string) error {
	command := "serve"
	if len(args) > 0 {
		command = args[0]
	}
	switch command {
	case "serve":
		return runServe(args[1:])
	case "admin":
		return runAdmin(args[1:])
	default:
		return fmt.Errorf("unknown command %q (available: serve, admin create, admin reset-password)", command)
	}
}

func runServe(args []string) error {
	fs := flag.NewFlagSet("serve", flag.ContinueOnError)
	if err := fs.Parse(args); err != nil {
		return err
	}
	if fs.NArg() > 0 {
		return fmt.Errorf("serve does not accept positional arguments")
	}

	cfg, err := config.Load()
	if err != nil {
		return fmt.Errorf("load config: %w", err)
	}
	logger := slog.New(slog.NewJSONHandler(os.Stdout, &slog.HandlerOptions{Level: slog.LevelInfo}))

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	if err := database.Migrate(ctx, cfg.DB); err != nil {
		return fmt.Errorf("migrate database: %w", err)
	}
	db, err := database.Open(ctx, cfg.DB, false)
	if err != nil {
		return err
	}
	defer db.Close()

	if err := os.MkdirAll(cfg.UploadDir, 0o750); err != nil {
		return fmt.Errorf("create upload dir: %w", err)
	}

	api, err := server.New(cfg, db, logger)
	if err != nil {
		return fmt.Errorf("create server: %w", err)
	}

	httpServer := &http.Server{
		Addr:              cfg.Addr,
		Handler:           api.Handler(),
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       15 * time.Second,
		WriteTimeout:      30 * time.Second,
		IdleTimeout:       60 * time.Second,
		MaxHeaderBytes:    1 << 20,
		ErrorLog:          slog.NewLogLogger(logger.Handler(), slog.LevelError),
	}
	httpServer.RegisterOnShutdown(api.CloseStreams)

	go api.RunCleanup(ctx)

	errCh := make(chan error, 1)
	go func() {
		errCh <- httpServer.ListenAndServe()
	}()

	logger.Info("server started",
		"env", cfg.Env,
		"addr", cfg.Addr,
		"db_host", cfg.DB.Host,
		"db_name", cfg.DB.Name,
		"cookie_secure", cfg.CookieSecure,
		"trust_proxy", cfg.TrustProxy,
	)

	select {
	case err := <-errCh:
		if err != nil && !errors.Is(err, http.ErrServerClosed) {
			return fmt.Errorf("http server: %w", err)
		}
		return nil
	case <-ctx.Done():
		logger.Info("shutdown signal received")
		api.CloseStreams()
		shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()
		if err := httpServer.Shutdown(shutdownCtx); err != nil {
			httpServer.Close()
			return fmt.Errorf("graceful shutdown: %w", err)
		}
		logger.Info("server stopped")
		return nil
	}
}

func runAdmin(args []string) error {
	if len(args) == 0 {
		return errors.New("usage: admin create -username <name> | admin reset-password -username <name>")
	}
	switch args[0] {
	case "create":
		return runAdminCreate(args[1:])
	case "reset-password":
		return runAdminResetPassword(args[1:])
	default:
		return fmt.Errorf("unknown admin subcommand %q", args[0])
	}
}

func loadAdminContext() (config.Config, *sql.DB, context.Context, context.CancelFunc, error) {
	cfg, err := config.Load()
	if err != nil {
		return config.Config{}, nil, nil, nil, fmt.Errorf("load config: %w", err)
	}
	ctx, cancel := context.WithTimeout(context.Background(), 60*time.Second)
	if err := database.Migrate(ctx, cfg.DB); err != nil {
		cancel()
		return config.Config{}, nil, nil, nil, fmt.Errorf("migrate database: %w", err)
	}
	db, err := database.Open(ctx, cfg.DB, false)
	if err != nil {
		cancel()
		return config.Config{}, nil, nil, nil, err
	}
	return cfg, db, ctx, cancel, nil
}

func readAdminInput(fs *flag.FlagSet, args []string) (username, password string, err error) {
	usernameFlag := fs.String("username", "", "admin username")
	if err := fs.Parse(args); err != nil {
		return "", "", err
	}
	if fs.NArg() > 0 {
		return "", "", errors.New("unexpected positional arguments")
	}
	username = strings.ToLower(strings.TrimSpace(*usernameFlag))
	if !adminUsernameRe.MatchString(username) {
		return "", "", errors.New("username must be 3-32 characters of lowercase letters, digits, dot, underscore, or hyphen")
	}
	password = os.Getenv("ADMIN_PASSWORD")
	if password == "" {
		return "", "", errors.New("ADMIN_PASSWORD environment variable is required")
	}
	if err := security.ValidatePassword(password, username); err != nil {
		return "", "", err
	}
	return username, password, nil
}

func runAdminCreate(args []string) error {
	username, password, err := readAdminInput(flag.NewFlagSet("admin create", flag.ContinueOnError), args)
	if err != nil {
		return err
	}
	cfg, db, ctx, cancel, err := loadAdminContext()
	if err != nil {
		return err
	}
	defer cancel()
	defer db.Close()

	hash, err := security.HashPassword(password)
	if err != nil {
		return err
	}
	now := time.Now().UTC()
	_, err = db.ExecContext(ctx,
		`INSERT INTO admins (username, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?)`,
		username, hash, now, now,
	)
	if err != nil {
		var mysqlErr *mysql.MySQLError
		if errors.As(err, &mysqlErr) && mysqlErr.Number == 1062 {
			return fmt.Errorf("admin %q already exists", username)
		}
		return fmt.Errorf("create admin: %w", err)
	}
	meta := fmt.Sprintf(`{"username":%q}`, username)
	if _, err := db.ExecContext(ctx,
		`INSERT INTO audit_logs (actor_type, actor_id, action, metadata, ip, created_at) VALUES ('system', NULL, 'admin_created', ?, '', ?)`,
		meta, now,
	); err != nil {
		return fmt.Errorf("write audit log: %w", err)
	}
	fmt.Printf("admin %q created using database %s\n", username, cfg.DB.Name)
	return nil
}

func runAdminResetPassword(args []string) error {
	username, password, err := readAdminInput(flag.NewFlagSet("admin reset-password", flag.ContinueOnError), args)
	if err != nil {
		return err
	}
	_, db, ctx, cancel, err := loadAdminContext()
	if err != nil {
		return err
	}
	defer cancel()
	defer db.Close()

	hash, err := security.HashPassword(password)
	if err != nil {
		return err
	}
	tx, err := db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()

	var adminID uint64
	err = tx.QueryRowContext(ctx, `SELECT id FROM admins WHERE username = ? FOR UPDATE`, username).Scan(&adminID)
	if errors.Is(err, sql.ErrNoRows) {
		return fmt.Errorf("admin %q not found", username)
	}
	if err != nil {
		return err
	}
	now := time.Now().UTC()
	if _, err := tx.ExecContext(ctx, `UPDATE admins SET password_hash = ?, updated_at = ? WHERE id = ?`, hash, now, adminID); err != nil {
		return err
	}
	if _, err := tx.ExecContext(ctx, `DELETE FROM admin_sessions WHERE admin_id = ?`, adminID); err != nil {
		return err
	}
	if _, err := tx.ExecContext(ctx,
		`INSERT INTO audit_logs (actor_type, actor_id, action, metadata, ip, created_at) VALUES ('system', NULL, 'admin_password_reset', ?, '', ?)`,
		fmt.Sprintf(`{"username":%q}`, username), now,
	); err != nil {
		return err
	}
	if err := tx.Commit(); err != nil {
		return err
	}
	fmt.Printf("password for admin %q updated; all active sessions revoked\n", username)
	return nil
}
