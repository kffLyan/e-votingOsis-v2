-- Admin panel: classes, candidate metadata, and recoverable token credentials.
-- Uses dynamic SQL so this migration stays idempotent if re-run after a partial failure.

CREATE TABLE IF NOT EXISTS kelas (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    nama VARCHAR(128) NOT NULL,
    tingkat VARCHAR(8) NOT NULL,
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL,
    UNIQUE KEY uk_kelas_nama (nama),
    CONSTRAINT chk_kelas_tingkat CHECK (tingkat IN ('X', 'XI', 'XII', 'Guru'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Paslon: classes of the candidate pair, publication status.
SET @col_exists := (
    SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'paslon' AND COLUMN_NAME = 'ketua_kelas'
);
SET @sql := IF(@col_exists = 0,
    'ALTER TABLE paslon ADD COLUMN ketua_kelas VARCHAR(128) NOT NULL DEFAULT '''' AFTER nama_wakil',
    'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @col_exists := (
    SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'paslon' AND COLUMN_NAME = 'wakil_kelas'
);
SET @sql := IF(@col_exists = 0,
    'ALTER TABLE paslon ADD COLUMN wakil_kelas VARCHAR(128) NOT NULL DEFAULT '''' AFTER ketua_kelas',
    'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @col_exists := (
    SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'paslon' AND COLUMN_NAME = 'status_publikasi'
);
SET @sql := IF(@col_exists = 0,
    'ALTER TABLE paslon ADD COLUMN status_publikasi VARCHAR(16) NOT NULL DEFAULT ''published'' AFTER foto_path',
    'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @con_exists := (
    SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS
    WHERE CONSTRAINT_SCHEMA = DATABASE() AND TABLE_NAME = 'paslon' AND CONSTRAINT_NAME = 'chk_paslon_status'
);
SET @sql := IF(@con_exists = 0,
    'ALTER TABLE paslon ADD CONSTRAINT chk_paslon_status CHECK (status_publikasi IN (''draft'', ''published''))',
    'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Token batches belong to a class so admin can view/print credentials per class.
SET @col_exists := (
    SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'token_batches' AND COLUMN_NAME = 'kelas_id'
);
SET @sql := IF(@col_exists = 0,
    'ALTER TABLE token_batches ADD COLUMN kelas_id BIGINT UNSIGNED NULL AFTER created_by',
    'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @fk_exists := (
    SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS
    WHERE CONSTRAINT_SCHEMA = DATABASE() AND TABLE_NAME = 'token_batches' AND CONSTRAINT_NAME = 'fk_token_batches_kelas'
);
SET @sql := IF(@fk_exists = 0,
    'ALTER TABLE token_batches ADD CONSTRAINT fk_token_batches_kelas FOREIGN KEY (kelas_id) REFERENCES kelas (id) ON DELETE RESTRICT',
    'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Encrypted copy of each token (AES-256-GCM, key derived from TOKEN_PEPPER)
-- so admins can re-print class PIN cards. Lookup still uses the HMAC hash.
SET @col_exists := (
    SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tokens' AND COLUMN_NAME = 'token_ciphertext'
);
SET @sql := IF(@col_exists = 0,
    'ALTER TABLE tokens ADD COLUMN token_ciphertext VARBINARY(255) NULL AFTER token_hash',
    'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
