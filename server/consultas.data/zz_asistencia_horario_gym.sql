ALTER TABLE asistencias
    MODIFY COLUMN id_horario_clase INT NULL;

ALTER TABLE asistencias
    ADD COLUMN id_horario_gym INT NULL AFTER id_horario_clase;

ALTER TABLE asistencias
    ADD CONSTRAINT fk_asistencia_horario_gym
    FOREIGN KEY (id_horario_gym)
    REFERENCES horarios_gym(id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT;

ALTER TABLE asistencias
    ADD UNIQUE KEY uq_asistencia_inscripcion_horario_gym_fecha
    (id_inscripcion, id_horario_gym, fecha);