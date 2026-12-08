# Tests de estructura del backend

Suite que valida que `src/` cumpla las convenciones de `AGENTS.md`,
`RUTAS.md` y `CONTROLADORES_SERVICIOS_DATA.md`.

**No necesita MySQL ni el servidor levantado**: solo lee los archivos de `src/`
con `fs`. Se puede correr en cualquier momento.

## Archivos

| Archivo             | Qué valida                                                                                                                                                                           |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --- | -------------------------------------------- |
| `layout.test.ts`    | Carpetas de `src/`, `Servicio` con S mayúscula, archivos base (`app.ts`, `index.ts`, `bd.ts`, `data-source.ts`), hooks, crons, `consultas.data/baseD.sql` y artefactos `.js` viejos. |
| `capas.test.ts`     | Un test por archivo real: `ruta X`, `controlador X`, `servicio X`, `data X`. Revisa la cadena `rutas → controladores → Servicio → data → hooks` y las prohibiciones de cada capa.    |
| `contratos.test.ts` | `TipadoData`, `CodigoEstadoHTTP`, `MAPA_*`, `handleControladores`, tsconfig, arranque en `0.0.0.0` con `PORT                                                                         |     | 4000`, crons y montaje de rutas en `app.ts`. |
| `helpers.ts`        | Utilidades compartidas de lectura (no es un test).                                                                                                                                   |

## Comandos (PowerShell, desde `server/`)

```powershell
cd server
$env:NODE_ENV='test'
```

### Toda la suite

```powershell
npx jest tests/estructura
```

### Ver el nombre de cada test (uno por archivo)

```powershell
npx jest tests/estructura --verbose --runInBand
```

### Un solo archivo de test

```powershell
npx jest tests/estructura/capas.test.ts --runInBand
npx jest tests/estructura/layout.test.ts --runInBand
npx jest tests/estructura/contratos.test.ts --runInBand
```

### Filtrar por dominio (ej. `caja`)

Los tests se llaman `ruta <archivo>`, `controlador <archivo>`,
`servicio <archivo>` y `data <archivo>`. El filtro `-t` busca en ese nombre:

```powershell
# Todo lo de caja: ruta, controlador, servicio y data
npx jest tests/estructura -t "caja" --runInBand

# Solo una capa de caja
npx jest tests/estructura -t "ruta caja.rutas.ts" --runInBand
npx jest tests/estructura -t "controlador caja.controlador.ts" --runInBand
npx jest tests/estructura -t "servicio caja.servicio.ts" --runInBand
npx jest tests/estructura -t "data caja.data.ts" --runInBand
```

### Filtrar por capa (todos los archivos)

```powershell
npx jest tests/estructura -t "capa rutas" --runInBand
npx jest tests/estructura -t "capa controladores" --runInBand
npx jest tests/estructura -t "capa Servicio" --runInBand
npx jest tests/estructura -t "capa data" --runInBand
```

> `--runInBand` es necesario con `-t` en Windows/Jest 30. Sin él, las suites que
> quedan sin tests hacen fallar el worker.

## Cómo leer un fallo

Si un archivo no cumple, el test falla con un mensaje que explica **qué pasa, por qué y cómo arreglarlo**:

```
● data alumno.data.ts › revisa la estructura de la capa data

  El archivo "data/alumno.data.ts" no cumple la estructura de su capa.

  1. Línea 562: La capa data ejecuta `.parse()` de Zod.
     Por qué: Zod se usa solo en la capa Servicio; data recibe los datos ya validados.
     Solución: Movés la validación al servicio y quitá el `.parse()` de data.
     Código: const datos = CrearAlumnoTreansaccionSchema.parse(data);
```

Cada problema trae:

- **Línea N**: dónde está el problema (si aplica).
- **Por qué**: la regla de `AGENTS.md` que se está rompiendo.
- **Solución**: qué cambiar para cumplirla.
- **Código**: la línea exacta que disparó el aviso.

Al corregir el archivo, su test pasa solo: **no hay que tocar los tests**.

## Qué revisa cada capa

**Rutas** (`src/rutas/*.ts`)

- Importa su controlador.
- Crea un `Router` y lo exporta por defecto.
- Endpoints con prefijo `/api/`.
- Sin Zod, sin SQL, sin `res.`, sin importar `data`.

**Controladores** (`src/controladores/*.ts`)

- Importa `../Servicio/`.
- Exporta `method` con handlers envueltos en `tryCatch`.
- Sin Zod ni `.parse()`.
- No importa `method` de `data`.
- No usa `res.status(...).json(...)` manual.
- `id_escuela` sale del token, no de `req.body` (única excepción documentada:
  `/api/usuario_admin_alta`, resuelta dinámicamente desde la ruta).

**Servicio** (`src/Servicio/*.ts`)

- Importa `../data/`.
- Exporta `method` con `tryCatchDatos`.
- Sin Express, sin `../bd`, sin hooks y sin queries propias.
- Cada función de `method` termina con el respaldo `ERROR_SERVIDOR` **alcanzable**: último `return`, con `error: true` y `code: "ERROR_SERVIDOR"`, y sin un retorno incondicional antes. El `message` es libre (dinámico, para saber qué falló); el `code` es obligatorio. Así, un `code` que ningún `if` contempló cae en el respaldo y se ve como 500 en vez de devolver `undefined` o un éxito falso.

**Data** (`src/data/*.ts`)

- Importa `../hooks/`.
- Exporta `method` con `tryCatchDatos`.
- Sin `.parse()` de Zod.
- Los `return { ... }` dentro de `iudEntidadTransaction` incluyen un `code` descriptivo (ej. `code: "TRANSACCION_OK"`). Los fallos se lanzan con `throw` y el hook los convierte en `TRANSACCION_FALLIDA`.
- Usa `slqEntidad` / `slqListado` (el typo es intencional).
- Si usa `listarEntidad`, la SQL trae `COUNT(*) OVER()`.

## Estado actual

```
Tests: 26 failed, 155 passed, 181 total
```

Los rojos son desviaciones reales del código, no fallos de la suite. La regla
del respaldo `ERROR_SERVIDOR` se aplica a **todos** los `src/Servicio/*.ts`
(antes solo a `caja.servicio.ts`); con el código actual falla en 22 funciones
de 10 archivos:

| Archivo                                            | Problema                                                                                                                        |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `src/Servicio/alumnos.servicios.ts`                | `modAlumno` no tiene el respaldo final alcanzable                                                                               |
| `src/Servicio/asistencia.servicio.ts`              | `asistencia`, `asistenciaManual`, `asistenciaQR`, `fechaAsistencia`, `infoAlumno`, `buscarAlumno`                               |
| `src/Servicio/flayer.servicio.ts`                  | `getFlayerEscuela`                                                                                                              |
| `src/Servicio/inscripciones.dashboard.servicio.ts` | `inscripcionesDashboardServicio`                                                                                                |
| `src/Servicio/inscripciones.servicios.ts`          | `listadoInscripciones`                                                                                                          |
| `src/Servicio/metricas.servicio.ts`                | `asistenciaClases`                                                                                                              |
| `src/Servicio/plantillas.servicios.ts`             | `altaPlantilla`, `bajaPlantilla`, `agregarAlumnosPlantilla`, `quitarAlumnoPlantilla`                                            |
| `src/Servicio/registro.gratuito.servicio.ts`       | `disponibilidadUsuario`                                                                                                         |
| `src/Servicio/rutas.protegidas.servicios.ts`       | `verificarSesion`                                                                                                               |
| `src/Servicio/usuario.servicio.ts`                 | `obtenerEscuelaPerfil`, `actualizarLogoEscuela`, `actualizarPortadaEscuela`, `quitarLogoEscuela`, `modificarDatosEscuelaPerfil` |

El resto de los rojos son las desviaciones ya documentadas:

| Archivo                                                   | Problema                                                    |
| --------------------------------------------------------- | ----------------------------------------------------------- |
| `src/rutas/admin.ruta.ts`                                 | endpoint `/ping` sin prefijo `/api/`                        |
| `src/controladores/auth.controlador.ts`                   | no importa `../Servicio/`                                   |
| `src/controladores/escuelas.controlador.ts:108`           | `id_escuela` tomado de `req.body`                           |
| `src/controladores/suscripcion.escuela.controlador.ts:18` | `id_escuela` tomado de `req.body`                           |
| `src/controladores/planes.controlador.ts`                 | sin Servicio, `.parse()` de Zod y data directa              |
| `src/data/alumno.data.ts:562`                             | `.parse()` de Zod en `data`                                 |
| `src/data/planes.data.ts`                                 | no usa los hooks genéricos                                  |
| `src/data/alumno.data.ts`                                 | returns de transacción sin `code` (179, 213, 216, 622, 711) |
| `src/data/asistencia.data.ts:510`                         | return de transacción sin `code`                            |
| `src/data/caja.data.ts`                                   | returns de transacción sin `code` (719, 888, 985, 1205)     |
| `src/data/inscripciones.data.ts`                          | returns de transacción sin `code` (196, 321)                |
| `src/data/niveles.data.ts:345`                            | return de transacción sin `code`                            |
| `src/data/plantillas.data.ts`                             | returns de transacción sin `code` (32, 46, 84, 97)          |
| `src/data/profesores.data.ts:372`                         | return de transacción sin `code`                            |
| `src/data/registro.gratuito.data.ts:74`                   | return de transacción sin `code`                            |
| `src/data/tipo_clases.data.ts:330`                        | return de transacción sin `code`                            |
| `src/data/tutores.data.ts`                                | returns de transacción sin `code` (257, 304)                |

## Notas

- `npm test` corre esta misma suite (ya no quedan otros tests en `tests/`).
- El script `npm test` usa sintaxis de `cmd` (`set NODE_ENV=test`); en PowerShell
  usá `$env:NODE_ENV='test'; npx jest ...`.
  Te los dejo otra vez en bloques separados para que puedas copiarlos con el botón de copiar de cada bloque.
