CREATE TABLE IF NOT EXISTS chat_conversaciones_privadas (
    id_chat_privado INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    id_chat_sala INT NOT NULL,
    id_usuario_a INT NOT NULL,
    dni_alumno_contexto_a BIGINT NOT NULL DEFAULT 0,
    id_usuario_b INT NOT NULL,
    dni_alumno_contexto_b BIGINT NOT NULL DEFAULT 0,
    fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uk_chat_privado_participantes (
        id_chat_sala,
        id_usuario_a,
        dni_alumno_contexto_a,
        id_usuario_b,
        dni_alumno_contexto_b
    ),
    INDEX idx_chat_privado_sala (id_chat_sala),
    CONSTRAINT fk_chat_privado_sala FOREIGN KEY (id_chat_sala)
        REFERENCES chat_salas(id_chat_sala) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_chat_privado_usuario_a FOREIGN KEY (id_usuario_a)
        REFERENCES usuarios(id_usuario) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_chat_privado_usuario_b FOREIGN KEY (id_usuario_b)
        REFERENCES usuarios(id_usuario) ON UPDATE CASCADE ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS chat_mensajes_privados (
    id_chat_mensaje_privado BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    id_chat_privado INT NOT NULL,
    id_usuario INT NOT NULL,
    dni_alumno_contexto BIGINT NOT NULL DEFAULT 0,
    contenido TEXT NOT NULL,
    fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_chat_privado_mensajes (id_chat_privado, id_chat_mensaje_privado),
    CONSTRAINT fk_chat_privado_mensaje_conversacion FOREIGN KEY (id_chat_privado)
        REFERENCES chat_conversaciones_privadas(id_chat_privado) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_chat_privado_mensaje_usuario FOREIGN KEY (id_usuario)
        REFERENCES usuarios(id_usuario) ON UPDATE CASCADE ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS chat_bloqueos_privados (
    id_chat_bloqueo_privado INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    id_chat_sala INT NOT NULL,
    id_usuario_bloqueador INT NOT NULL,
    id_usuario_bloqueado INT NOT NULL,
    fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uk_chat_bloqueo_par (id_chat_sala, id_usuario_bloqueador, id_usuario_bloqueado),
    CONSTRAINT fk_chat_bloqueo_sala FOREIGN KEY (id_chat_sala)
        REFERENCES chat_salas(id_chat_sala) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_chat_bloqueo_bloqueador FOREIGN KEY (id_usuario_bloqueador)
        REFERENCES usuarios(id_usuario) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_chat_bloqueo_bloqueado FOREIGN KEY (id_usuario_bloqueado)
        REFERENCES usuarios(id_usuario) ON UPDATE CASCADE ON DELETE CASCADE
);