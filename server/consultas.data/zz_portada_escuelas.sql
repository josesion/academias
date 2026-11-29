/* Columnas independientes para la portada de cada escuela. */
ALTER TABLE escuelas
    ADD COLUMN url_portada VARCHAR(255) DEFAULT NULL AFTER public_id,
    ADD COLUMN public_id_portada VARCHAR(255) DEFAULT NULL AFTER url_portada;