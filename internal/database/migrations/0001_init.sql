CREATE TABLE IF NOT EXISTS election_settings (
    id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
    title VARCHAR(150) NOT NULL,
    status VARCHAR(16) NOT NULL,
    opened_at DATETIME(3) NULL,
    closed_at DATETIME(3) NULL,
    updated_at DATETIME(3) NOT NULL,
    CONSTRAINT chk_election_status CHECK (status IN ('draft', 'open', 'closed')),
    CONSTRAINT chk_election_singleton CHECK (id = 1)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO election_settings (id, title, status, updated_at)
VALUES (1, 'Pemilihan Ketua OSIS', 'draft', UTC_TIMESTAMP(3));

CREATE TABLE IF NOT EXISTS admins (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(64) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL,
    UNIQUE KEY uk_admins_username (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS admin_sessions (
    token_hash BINARY(32) NOT NULL PRIMARY KEY,
    admin_id BIGINT UNSIGNED NOT NULL,
    csrf_token VARCHAR(64) NOT NULL,
    expires_at DATETIME(3) NOT NULL,
    created_at DATETIME(3) NOT NULL,
    ip VARCHAR(45) NOT NULL DEFAULT '',
    user_agent VARCHAR(255) NOT NULL DEFAULT '',
    KEY idx_admin_sessions_admin (admin_id),
    KEY idx_admin_sessions_expires (expires_at),
    CONSTRAINT fk_admin_sessions_admin FOREIGN KEY (admin_id) REFERENCES admins (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS paslon (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    nomor_urut TINYINT UNSIGNED NOT NULL,
    nama_ketua VARCHAR(128) NOT NULL,
    nama_wakil VARCHAR(128) NOT NULL,
    tagline VARCHAR(255) NOT NULL DEFAULT '',
    visi TEXT NOT NULL,
    misi JSON NOT NULL,
    program_kerja JSON NOT NULL,
    foto_path VARCHAR(255) NOT NULL DEFAULT '',
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL,
    UNIQUE KEY uk_paslon_nomor (nomor_urut)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS token_batches (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    created_by BIGINT UNSIGNED NOT NULL,
    quantity SMALLINT UNSIGNED NOT NULL,
    created_at DATETIME(3) NOT NULL,
    KEY idx_token_batches_created (created_at),
    CONSTRAINT fk_token_batches_admin FOREIGN KEY (created_by) REFERENCES admins (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS tokens (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    batch_id BIGINT UNSIGNED NOT NULL,
    token_hash BINARY(32) NOT NULL,
    status VARCHAR(16) NOT NULL DEFAULT 'unused',
    reserved_until DATETIME(3) NULL,
    used_at DATETIME(3) NULL,
    created_at DATETIME(3) NOT NULL,
    UNIQUE KEY uk_tokens_hash (token_hash),
    KEY idx_tokens_batch_status (batch_id, status),
    KEY idx_tokens_status_reserved (status, reserved_until),
    CONSTRAINT fk_tokens_batch FOREIGN KEY (batch_id) REFERENCES token_batches (id) ON DELETE RESTRICT,
    CONSTRAINT chk_tokens_status CHECK (status IN ('unused', 'in_use', 'used', 'revoked'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ballot_sessions (
    token_hash BINARY(32) NOT NULL PRIMARY KEY,
    token_id BIGINT UNSIGNED NOT NULL,
    csrf_token VARCHAR(64) NOT NULL,
    expires_at DATETIME(3) NOT NULL,
    voted_at DATETIME(3) NULL,
    created_at DATETIME(3) NOT NULL,
    KEY idx_ballot_sessions_token (token_id),
    KEY idx_ballot_sessions_expires (expires_at),
    CONSTRAINT fk_ballot_sessions_token FOREIGN KEY (token_id) REFERENCES tokens (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Votes are anonymous: they are intentionally not linked to a token or session.
CREATE TABLE IF NOT EXISTS votes (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    paslon_id BIGINT UNSIGNED NOT NULL,
    created_at DATETIME(3) NOT NULL,
    KEY idx_votes_paslon (paslon_id),
    CONSTRAINT fk_votes_paslon FOREIGN KEY (paslon_id) REFERENCES paslon (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS audit_logs (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    actor_type VARCHAR(16) NOT NULL,
    actor_id BIGINT UNSIGNED NULL,
    action VARCHAR(64) NOT NULL,
    metadata JSON NULL,
    ip VARCHAR(45) NOT NULL DEFAULT '',
    created_at DATETIME(3) NOT NULL,
    KEY idx_audit_logs_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
