-- Correccion manual del esquema de chat para la base destino.
-- Ejecutar una sola vez, despues de verificar que los objetos no existan.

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