CREATE TABLE IF NOT EXISTS mercado_pago_cuenta_escuela (
    id_escuela INT NOT NULL PRIMARY KEY,
    mp_user_id BIGINT UNSIGNED NOT NULL,
    access_token_cifrado TEXT NOT NULL,
    refresh_token_cifrado TEXT NOT NULL,
    access_token_expira_en DATETIME NOT NULL,
    scope VARCHAR(512) DEFAULT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_mp_cuenta_escuela
        FOREIGN KEY (id_escuela) REFERENCES escuelas(id_escuela)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS mercado_pago_oauth_estado (
    state_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL PRIMARY KEY,
    id_escuela INT NOT NULL,
    id_usuario INT NOT NULL,
    code_verifier_cifrado TEXT NOT NULL,
    expira_en DATETIME NOT NULL,
    consumido_en DATETIME DEFAULT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_mp_oauth_estado_expira (expira_en),
    CONSTRAINT fk_mp_oauth_estado_escuela
        FOREIGN KEY (id_escuela) REFERENCES escuelas(id_escuela)
        ON DELETE CASCADE,
    CONSTRAINT fk_mp_oauth_estado_usuario
        FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
