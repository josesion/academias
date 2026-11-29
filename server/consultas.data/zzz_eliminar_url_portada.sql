/* url_portada se deriva desde public_id_portada; se elimina la columna duplicada. */
SET @existe_url_portada = (
    SELECT COUNT(*)
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'escuelas'
      AND COLUMN_NAME = 'url_portada'
);

SET @sql_migrar_url_portada = IF(
    @existe_url_portada > 0,
    'UPDATE escuelas SET public_id_portada = SUBSTRING(url_portada, LOCATE(''/portada_escuela/'', url_portada) + 1) WHERE public_id_portada IS NULL AND LOCATE(''/portada_escuela/'', url_portada) > 0',
    'SELECT 1'
);

PREPARE stmt_migrar_url_portada FROM @sql_migrar_url_portada;
EXECUTE stmt_migrar_url_portada;
DEALLOCATE PREPARE stmt_migrar_url_portada;

SET @sql_eliminar_url_portada = IF(
    @existe_url_portada > 0,
    'ALTER TABLE escuelas DROP COLUMN url_portada',
    'SELECT 1'
);

PREPARE stmt_eliminar_url_portada FROM @sql_eliminar_url_portada;
EXECUTE stmt_eliminar_url_portada;
DEALLOCATE PREPARE stmt_eliminar_url_portada;