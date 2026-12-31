CREATE TABLE IF NOT EXISTS chat_salas (
    id_chat_sala INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    id_escuela INT NOT NULL,
    creada_por INT NOT NULL,
    id_categoria INT NULL,
    nombre VARCHAR(100) NOT NULL,
    descripcion VARCHAR(500) NULL,
    orden INT NOT NULL DEFAULT 0,
    solo_lectura TINYINT(1) NOT NULL DEFAULT 0,
    estado ENUM('activos', 'inactivos') NOT NULL DEFAULT 'activos',
    fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_modificacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_chat_salas_escuela_estado (id_escuela, estado),
    INDEX idx_chat_salas_categoria_orden (id_categoria, orden, id_chat_sala),
    CONSTRAINT fk_chat_salas_escuela FOREIGN KEY (id_escuela)
        REFERENCES escuelas(id_escuela) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_chat_salas_creada_por FOREIGN KEY (creada_por)
        REFERENCES usuarios(id_usuario) ON UPDATE CASCADE ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS chat_mensajes (
    id_chat_mensaje BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    id_chat_sala INT NOT NULL,
    id_usuario INT NOT NULL,
    dni_alumno_contexto BIGINT NULL,
    id_mensaje_padre BIGINT NULL,
    contenido TEXT NOT NULL,
    es_fijado TINYINT(1) NOT NULL DEFAULT 0,
    fecha_borrado DATETIME NULL,
    borrado_por INT NULL,
    fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_chat_mensajes_sala_id (id_chat_sala, id_chat_mensaje),
    INDEX idx_chat_mensajes_hilo (id_chat_sala, id_mensaje_padre, id_chat_mensaje),
    INDEX idx_chat_mensajes_fijados (id_chat_sala, es_fijado, fecha_borrado, id_chat_mensaje),
    CONSTRAINT fk_chat_mensajes_sala FOREIGN KEY (id_chat_sala)
        REFERENCES chat_salas(id_chat_sala) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_chat_mensajes_usuario FOREIGN KEY (id_usuario)
        REFERENCES usuarios(id_usuario) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_chat_mensajes_alumno FOREIGN KEY (dni_alumno_contexto)
        REFERENCES alumnos(dni_alumno) ON UPDATE CASCADE ON DELETE SET NULL,
    CONSTRAINT fk_chat_mensajes_padre FOREIGN KEY (id_mensaje_padre)
        REFERENCES chat_mensajes(id_chat_mensaje) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_chat_mensajes_borrado_por FOREIGN KEY (borrado_por)
        REFERENCES usuarios(id_usuario) ON UPDATE CASCADE ON DELETE SET NULL
);