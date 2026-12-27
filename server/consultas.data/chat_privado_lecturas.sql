CREATE TABLE IF NOT EXISTS chat_lecturas_privadas (
    id_chat_privado INT NOT NULL,
    id_usuario INT NOT NULL,
    dni_alumno_contexto BIGINT NOT NULL DEFAULT 0,
    ultimo_mensaje_leido BIGINT NOT NULL DEFAULT 0,
    actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id_chat_privado, id_usuario, dni_alumno_contexto),
    INDEX idx_chat_lecturas_participante (id_usuario, dni_alumno_contexto),
    CONSTRAINT fk_chat_lectura_conversacion FOREIGN KEY (id_chat_privado)
        REFERENCES chat_conversaciones_privadas(id_chat_privado) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_chat_lectura_usuario FOREIGN KEY (id_usuario)
        REFERENCES usuarios(id_usuario) ON UPDATE CASCADE ON DELETE CASCADE
);