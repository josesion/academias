CREATE TABLE IF NOT EXISTS categorias_chats (
    id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    id_escuela INT NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    orden INT NOT NULL DEFAULT 0,
    activo TINYINT(1) NOT NULL DEFAULT 1,
    fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_categorias_chats_escuela_nombre (id_escuela, nombre),
    INDEX idx_categorias_chats_escuela_activo_orden (id_escuela, activo, orden, id),
    CONSTRAINT fk_categorias_chats_escuela FOREIGN KEY (id_escuela)
        REFERENCES escuelas(id_escuela) ON UPDATE CASCADE ON DELETE CASCADE
);

ALTER TABLE chat_salas
    ADD COLUMN id_categoria INT NULL;

ALTER TABLE chat_salas
    ADD COLUMN orden INT NOT NULL DEFAULT 0;

ALTER TABLE chat_salas
    ADD COLUMN solo_lectura TINYINT(1) NOT NULL DEFAULT 0;

ALTER TABLE chat_salas
    ADD INDEX idx_chat_salas_categoria_orden (id_categoria, orden, id_chat_sala);

ALTER TABLE chat_salas
    ADD CONSTRAINT fk_chat_salas_categoria FOREIGN KEY (id_categoria)
        REFERENCES categorias_chats(id) ON UPDATE CASCADE ON DELETE SET NULL;

ALTER TABLE chat_mensajes
    ADD COLUMN id_mensaje_padre BIGINT NULL;

ALTER TABLE chat_mensajes
    ADD COLUMN es_fijado TINYINT(1) NOT NULL DEFAULT 0;

ALTER TABLE chat_mensajes
    ADD COLUMN fecha_borrado DATETIME NULL;

ALTER TABLE chat_mensajes
    ADD COLUMN borrado_por INT NULL;

ALTER TABLE chat_mensajes
    ADD INDEX idx_chat_mensajes_hilo (id_chat_sala, id_mensaje_padre, id_chat_mensaje);

ALTER TABLE chat_mensajes
    ADD INDEX idx_chat_mensajes_fijados (id_chat_sala, es_fijado, fecha_borrado, id_chat_mensaje);

ALTER TABLE chat_mensajes
    ADD CONSTRAINT fk_chat_mensajes_padre FOREIGN KEY (id_mensaje_padre)
        REFERENCES chat_mensajes(id_chat_mensaje) ON UPDATE CASCADE ON DELETE RESTRICT;

ALTER TABLE chat_mensajes
    ADD CONSTRAINT fk_chat_mensajes_borrado_por FOREIGN KEY (borrado_por)
        REFERENCES usuarios(id_usuario) ON UPDATE CASCADE ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS mensajes_reacciones (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    id_mensaje BIGINT NOT NULL,
    id_usuario INT NOT NULL,
    emoji VARCHAR(32) CHARACTER SET utf8mb4 NOT NULL,
    fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_mensajes_reacciones_mensaje_usuario_emoji (id_mensaje, id_usuario, emoji),
    INDEX idx_mensajes_reacciones_mensaje (id_mensaje),
    CONSTRAINT fk_mensajes_reacciones_mensaje FOREIGN KEY (id_mensaje)
        REFERENCES chat_mensajes(id_chat_mensaje) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_mensajes_reacciones_usuario FOREIGN KEY (id_usuario)
        REFERENCES usuarios(id_usuario) ON UPDATE CASCADE ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS chat_silencios (
    id_chat_silencio BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    id_chat_sala INT NOT NULL,
    dni_alumno BIGINT NOT NULL,
    silenciado_por INT NOT NULL,
    fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_chat_silencios_sala_alumno (id_chat_sala, dni_alumno),
    INDEX idx_chat_silencios_alumno (dni_alumno, id_chat_sala),
    CONSTRAINT fk_chat_silencios_sala FOREIGN KEY (id_chat_sala)
        REFERENCES chat_salas(id_chat_sala) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_chat_silencios_alumno FOREIGN KEY (dni_alumno)
        REFERENCES alumnos(dni_alumno) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_chat_silencios_titular FOREIGN KEY (silenciado_por)
        REFERENCES usuarios(id_usuario) ON UPDATE CASCADE ON DELETE RESTRICT
);