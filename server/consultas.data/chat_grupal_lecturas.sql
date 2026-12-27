CREATE TABLE IF NOT EXISTS chat_lecturas_grupales (
    id_chat_sala INT NOT NULL,
    id_usuario INT NOT NULL,
    dni_alumno_contexto BIGINT NOT NULL DEFAULT 0,
    ultimo_mensaje_leido BIGINT NOT NULL DEFAULT 0,
    actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id_chat_sala, id_usuario, dni_alumno_contexto),
    INDEX idx_chat_lecturas_grupales_usuario (id_usuario, dni_alumno_contexto),
    CONSTRAINT fk_chat_lecturas_grupales_sala FOREIGN KEY (id_chat_sala)
        REFERENCES chat_salas(id_chat_sala) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_chat_lecturas_grupales_usuario FOREIGN KEY (id_usuario)
        REFERENCES usuarios(id_usuario) ON UPDATE CASCADE ON DELETE CASCADE
);