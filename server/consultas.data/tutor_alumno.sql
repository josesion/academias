CREATE TABLE IF NOT EXISTS tutor_alumno (
    id_tutor INT NOT NULL,
    dni_alumno BIGINT NOT NULL,
    relacion_con_alumno VARCHAR(100) NOT NULL,
    estado VARCHAR(50) DEFAULT 'activos',

    PRIMARY KEY (id_tutor, dni_alumno),
    INDEX idx_tutor_alumno_dni (dni_alumno)
);