ALTER TABLE tutores
    DROP FOREIGN KEY fk_tutor_alumno,
    DROP INDEX idx_tutores_dni_alumno,
    DROP COLUMN relacion_con_alumno,
    DROP COLUMN dni_alumno,
    MODIFY COLUMN email VARCHAR(255) NOT NULL,
    ADD COLUMN id_usuario INT NULL,
    ADD COLUMN id_escuela INT NULL,
    ADD COLUMN fecha_alta DATE DEFAULT (CURRENT_DATE),
    ADD UNIQUE KEY uq_tutores_email (email),
    ADD INDEX idx_tutores_usuario (id_usuario),
    ADD CONSTRAINT fk_tutor_usuario
        FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario) ON DELETE SET NULL,
    ADD CONSTRAINT fk_tutor_escuela
        FOREIGN KEY (id_escuela) REFERENCES escuelas(id_escuela) ON DELETE SET NULL;

ALTER TABLE tutor_alumno
    ADD CONSTRAINT fk_ta_tutor
        FOREIGN KEY (id_tutor) REFERENCES tutores(id_tutor) ON DELETE CASCADE;

ALTER TABLE tutor_alumno
    ADD CONSTRAINT fk_ta_alumno
        FOREIGN KEY (dni_alumno) REFERENCES alumnos(dni_alumno) ON DELETE CASCADE;