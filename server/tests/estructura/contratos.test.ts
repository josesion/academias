import path from "path";
import ts from "typescript";

import { CodigoEstadoHTTP } from "../../src/tipados/generico";

import {
    RAIZ_SERVER,
    leerRaiz,
    leerSrc,
    listarTs,
    sinComentarios,
} from "./helpers";

/**
 * Verifica los contratos compartidos de `AGENTS.md`:
 * `TipadoData`, códigos HTTP, MAPA de respuestas, hooks, tsconfig, arranque
 * del server y montaje de rutas.
 */
describe("Estructura · contrato TipadoData y códigos", () => {
    it("TipadoData declara error, message, data, paginacion, code y errorsDetails", () => {
        const codigo = leerSrc("tipados/tipado.data.ts");

        expect(codigo).toMatch(/export\s+type\s+TipadoData\s*</);
        expect(codigo).toMatch(/error\s*:\s*boolean/);
        expect(codigo).toMatch(/message\s*:\s*string/);
        expect(codigo).toMatch(/data\s*\?/);
        expect(codigo).toMatch(/paginacion\s*\?/);
        expect(codigo).toMatch(/code\s*:\s*string/);
        expect(codigo).toMatch(/errorsDetails\s*\?/);
    });

    it("la paginación usa pagina, limite, contadorPagina y totalRegistros opcional", () => {
        const codigo = leerSrc("tipados/tipado.data.ts");

        expect(codigo).toMatch(/pagina\s*:\s*number/);
        expect(codigo).toMatch(/limite\s*:\s*number/);
        expect(codigo).toMatch(/contadorPagina\s*:\s*number/);
        expect(codigo).toMatch(/totalRegistros\s*\?/);
    });

    it("el enum CodigoEstadoHTTP expone los status del contrato", () => {
        expect(CodigoEstadoHTTP.OK).toBe(200);
        expect(CodigoEstadoHTTP.CREADO).toBe(201);
        expect(CodigoEstadoHTTP.NO_AUTORIZADO).toBe(401);
        expect(CodigoEstadoHTTP.PROHIBIDO).toBe(403);
        expect(CodigoEstadoHTTP.NO_ENCONTRADO).toBe(404);
        expect(CodigoEstadoHTTP.CONFLICTO).toBe(409);
        expect(CodigoEstadoHTTP.ENTIDAD_NO_PROCESABLE).toBe(422);
        expect(CodigoEstadoHTTP.ERROR_INTERNO_SERVIDOR).toBe(500);
    });

    it("handleControladores decide por `code` y cae en ERROR_INTERNO_SERVIDOR", () => {
        const codigo = leerSrc("utils/handleControladores.ts");

        expect(codigo).toMatch(/export\s+const\s+handleControladores/);
        expect(codigo).toMatch(/map\s*\[\s*result\.code\s*\]/);
        expect(codigo).toMatch(/ERROR_INTERNO_SERVIDOR/);
        expect(codigo).toMatch(/CodigoEstadoHTTP\.OK/);
    });
});

describe("Estructura · capa de respuestas", () => {
    it("cada archivo declara al menos un MAPA_", () => {
        const invalidos = listarTs("respuestas").filter(
            (nombre) => !/export\s+const\s+MAPA_/.test(leerSrc(`respuestas/${nombre}`)),
        );

        expect(invalidos).toEqual([]);
    });

    it("cada MAPA incluye una entrada de error de servidor por defecto", () => {
        const invalidos = listarTs("respuestas").filter(
            (nombre) => !/ERROR_(INTERNO_)?SERVIDOR/.test(leerSrc(`respuestas/${nombre}`)),
        );

        expect(invalidos).toEqual([]);
    });

    it("cada archivo usa el enum CodigoEstadoHTTP (sin números mágicos)", () => {
        const sinEnum = listarTs("respuestas").filter(
            (nombre) => !/CodigoEstadoHTTP/.test(leerSrc(`respuestas/${nombre}`)),
        );
        const conNumeros = listarTs("respuestas").filter((nombre) =>
            /status\s*:\s*\d+/.test(sinComentarios(leerSrc(`respuestas/${nombre}`))),
        );

        expect(sinEnum).toEqual([]);
        expect(conNumeros).toEqual([]);
    });

    it("las claves de los MAPA son UPPER_SNAKE_CASE", () => {
        const violaciones: string[] = [];

        for (const nombre of listarTs("respuestas")) {
            const codigo = sinComentarios(leerSrc(`respuestas/${nombre}`));
            const patron = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*:\s*\{\s*status\s*:/gm;
            let coincidencia: RegExpExecArray | null;

            while ((coincidencia = patron.exec(codigo)) !== null) {
                const clave = coincidencia[1];
                if (!/^[A-Z][A-Z0-9_]*$/.test(clave)) {
                    violaciones.push(`${nombre}: ${clave}`);
                }
            }
        }

        expect(violaciones).toEqual([]);
    });
});

describe("Estructura · hooks genéricos", () => {
    const HOOKS: Array<[string, string]> = [
        ["iudEntidad.ts", "iudEntidad"],
        ["buscarExistenteEntidad.ts", "buscarExistenteEntidad"],
        ["iudEntidadTRansaccion.ts", "iudEntidadTransaction"],
        ["funcionListar.ts", "listarEntidad"],
        ["funcionListarSinPag.ts", "listarEntidadSinPaginacion"],
    ];

    it.each(HOOKS)("%s exporta %s", (archivo, nombre) => {
        expect(leerSrc(`hooks/${archivo}`)).toMatch(
            new RegExp(`export\\s+const\\s+${nombre}\\b`),
        );
    });
});

describe("Estructura · arranque y montaje", () => {
    it("tsconfig mantiene strict + noUnused* + noImplicitReturns y CommonJS", () => {
        const codigo = leerRaiz("tsconfig.json");

        expect(codigo).toMatch(/"strict"\s*:\s*true/);
        expect(codigo).toMatch(/"noUnusedLocals"\s*:\s*true/);
        expect(codigo).toMatch(/"noUnusedParameters"\s*:\s*true/);
        expect(codigo).toMatch(/"noImplicitReturns"\s*:\s*true/);
        expect(codigo).toMatch(/"module"\s*:\s*"commonjs"/);
        expect(codigo).toMatch(/"rootDir"\s*:\s*"\.\/src"/);
        expect(codigo).toMatch(/"outDir"\s*:\s*"\.\/build"/);
    });

    it("index.ts escucha en 0.0.0.0 con PORT o 4000", () => {
        const codigo = leerSrc("index.ts");

        expect(codigo).toContain('"0.0.0.0"');
        expect(codigo).toMatch(
            /Number\s*\(\s*process\.env\.PORT\s*\)\s*\|\|\s*4000/,
        );
    });

    it("index.ts arranca los 4 crons al boot", () => {
        const codigo = leerSrc("index.ts");
        const crons = [
            "iniciarCronVencimientoInscripciones",
            "iniciarCronVencimientoSuscripcion",
            "iniciarCronPurgaLogs",
            "iniciarCronPurgaHistorial",
        ];

        for (const cron of crons) {
            expect(codigo).toContain(cron);
        }
    });

    it("app.ts monta todas las rutas de src/rutas", () => {
        const app = leerRaiz("src/app.ts");
        const sinMontar = listarTs("rutas").filter((archivo) => {
            const base = archivo.replace(/\.ts$/, "");
            return !app.includes(base);
        });

        expect(sinMontar).toEqual([]);
    });

    it("cada esquema de src/squemas usa z.object y z.infer", () => {
        const invalidos = listarTs("squemas").filter((nombre) => {
            const codigo = leerSrc(`squemas/${nombre}`);
            return !/z\.object/.test(codigo) || !/z\.infer/.test(codigo);
        });

        expect(invalidos).toEqual([]);
    });
});

describe("Estructura · compilación de tipos", () => {
    /**
     * Los tests de estructura leen texto y no detectan código roto (por ejemplo,
     * una función a la que le falta el `return` final). Este test compila `src/`
     * con el `tsconfig.json` real para que ese tipo de error también falle.
     */
    it("src compila sin errores de TypeScript", () => {
        const rutaConfig = path.join(RAIZ_SERVER, "tsconfig.json");
        const config = ts.readConfigFile(rutaConfig, ts.sys.readFile);

        if (config.error) {
            throw new Error(
                ts.flattenDiagnosticMessageText(config.error.messageText, "\n"),
            );
        }

        const parseada = ts.parseJsonConfigFileContent(
            config.config,
            ts.sys,
            RAIZ_SERVER,
            undefined,
            rutaConfig,
        );
        const programa = ts.createProgram(parseada.fileNames, parseada.options);
        const diagnosticos = ts.getPreEmitDiagnostics(programa);

        if (diagnosticos.length === 0) {
            return;
        }

        const detalle = diagnosticos.map((diagnostico) => {
            const mensaje = ts.flattenDiagnosticMessageText(
                diagnostico.messageText,
                "\n",
            );

            if (!diagnostico.file || diagnostico.start === undefined) {
                return mensaje;
            }

            const { line } = diagnostico.file.getLineAndCharacterOfPosition(
                diagnostico.start,
            );
            const archivo = path
                .relative(RAIZ_SERVER, diagnostico.file.fileName)
                .split(path.sep)
                .join("/");

            return `${archivo}:${line + 1} → ${mensaje}`;
        });

        throw new Error(
            "El código de `src/` no compila. Corregí estos errores antes de seguir:\n\n" +
                detalle
                    .map((problema, indice) => `  ${indice + 1}. ${problema}`)
                    .join("\n") +
                "\n",
        );
    }, 120000);
});

describe("Asistencia · clases en curso y próximas", () => {
    const codigo = sinComentarios(leerSrc("data/asistencia.data.ts"));

    it("limita las próximas clases a la hora futura más cercana", () => {
        const inicio = codigo.indexOf("const clase_proxima_clase");
        const fin = codigo.indexOf("const infoAlumnoData", inicio);
        const consulta = codigo.slice(inicio, fin);

        expect(consulta).toMatch(
            /CAST\s*\(\s*hc\.hora_inicio\s+AS\s+TIME\s*\)\s*=\s*\(\s*SELECT\s+MIN\s*\(/i,
        );
        expect(consulta).toMatch(
            /MIN\s*\(\s*CAST\s*\(\s*h2\.hora_inicio\s+AS\s+TIME\s*\)\s*\)/i,
        );
        expect(consulta).toMatch(/h2\.id_escuela\s*=\s*\?/i);
        expect(consulta).toMatch(/h2\.estado\s*=\s*\?/i);
        expect(consulta).toMatch(/h2\.vigente\s*=\s*1/i);
        expect(consulta).toMatch(/h2\.dia_semana\s*=\s*\?/i);
        expect(consulta).toMatch(/h2\.hora_inicio[\s\S]*?>\s*CAST\(NOW\(\) AS TIME\)/i);
    });

    it("acepta todas las salas que comparten la próxima hora", () => {
        const inicio = codigo.indexOf("const horarioEnCursoOProxima");
        const fin = codigo.indexOf("const buscarAlumnoData", inicio);
        const validacion = codigo.slice(inicio, fin);

        expect(validacion).toMatch(
            /CAST\s*\(\s*hc\.hora_inicio\s+AS\s+TIME\s*\)\s*=\s*\(\s*SELECT\s+MIN\s*\(/i,
        );
        expect(validacion).toMatch(
            /MIN\s*\(\s*CAST\s*\(\s*h2\.hora_inicio\s+AS\s+TIME\s*\)\s*\)/i,
        );
        expect(validacion).toMatch(/h2\.id_escuela\s*=\s*\?/i);
        expect(validacion).toMatch(/h2\.estado\s*=\s*\?/i);
        expect(validacion).toMatch(/h2\.vigente\s*=\s*1/i);
        expect(validacion).toMatch(/h2\.dia_semana\s*=\s*\?/i);
        expect(validacion).toMatch(/h2\.hora_inicio[\s\S]*?>\s*CAST\(NOW\(\) AS TIME\)/i);
    });
});

describe("Alta de alumno · prevalidación de credenciales", () => {
    it("usa la utilidad genérica de validación con cinco intentos antes de enviar los correos", () => {
        const servicio = sinComentarios(leerSrc("Servicio/alumnos.servicios.ts"));
        const utilidad = sinComentarios(leerSrc("utils/validacionCredencialesAlta.ts"));

        expect(utilidad).toMatch(/bcrypt\.compare/);
        expect(utilidad).toMatch(/MAX_INTENTOS_VALIDACION_CREDENCIALES\s*=\s*5/);
        expect(utilidad).toMatch(/intento\s*<=\s*MAX_INTENTOS_VALIDACION_CREDENCIALES/);
        expect(utilidad).toMatch(/cantidadDigitos:\s*number/);
        expect(utilidad).toMatch(/length:\s*cantidadDigitos/);
        expect(utilidad).toMatch(/logger\.error\(/);
        expect(utilidad).toMatch(/codigo:\s*"ALTA_CREDENCIALES_NO_VALIDAS"/);
        expect(utilidad).toMatch(/actualizarContrasena:\s*\(idUsuario:\s*number,\s*contrasena:\s*string\)\s*=>\s*Promise<boolean>/);
        expect(utilidad).not.toMatch(/USUARIOS_MODIFICAR/);
        expect(servicio).toMatch(/dataLogin\.loginDataGenerico/);
        expect(servicio).toMatch(/dataAlumno\.actualizarContrasenaTemporal/);
        expect(servicio).toMatch(/validarYRepararCredencialesAlta/);
        expect(servicio).toMatch(/cantidadDigitos:\s*6/);

        const inicioReparacion = utilidad.indexOf("export const validarYRepararCredencialesAlta");
        const reparacion = utilidad.slice(inicioReparacion);
        expect(reparacion.indexOf("comprobarCredenciales")).toBeGreaterThanOrEqual(0);
        expect(reparacion.indexOf("comprobarCredenciales")).toBeLessThan(
            reparacion.indexOf("actualizarContrasena(idUsuario"),
        );
        expect(reparacion).toMatch(/estado\s*!==\s*"CONTRASENA_INVALIDA"\s*\|\|\s*intento\s*===\s*MAX_INTENTOS_VALIDACION_CREDENCIALES/);

        const inicioMenor = servicio.indexOf('if (registroMenor.code === "TRANSACCION_OK")');
        const finMenor = servicio.indexOf("await registroHistorial", inicioMenor);
        const flujoMenor = servicio.slice(inicioMenor, finMenor);
        expect(flujoMenor.indexOf("validarYRepararCredencialesAlta")).toBeGreaterThanOrEqual(0);
        expect(flujoMenor.indexOf("validarYRepararCredencialesAlta")).toBeLessThan(
            flujoMenor.indexOf("enviarCorreoEnBackground"),
        );

        const inicioAdulto = servicio.indexOf('if (registrarAlumno.code === "TRANSACCION_OK")');
        const finAdulto = servicio.indexOf("// Verifico si el alumno ya se encuentra", inicioAdulto);
        const flujoAdulto = servicio.slice(inicioAdulto, finAdulto);
        expect(flujoAdulto.indexOf("validarYRepararCredencialesAlta")).toBeGreaterThanOrEqual(0);
        expect(flujoAdulto.indexOf("validarYRepararCredencialesAlta")).toBeLessThan(
            flujoAdulto.indexOf("enviarCorreoEnBackground"),
        );
    });
});

describe("Alta de alumno adulto sin DNI · colisión del identificador interno", () => {
    it("reintenta con otro DNI interno si el calculado ya ocupa la clave primaria", () => {
        const servicio = sinComentarios(leerSrc("Servicio/alumnos.servicios.ts"));
        const data = sinComentarios(leerSrc("data/alumno.data.ts"));

        expect(servicio).toMatch(/existeAlumno\.data\?\.dni_alumno/);
        expect(servicio).toMatch(/Math\.random\(\) \* 900000000/);
        expect(servicio).toMatch(/altaAlumnoTransaccion\(alumnoDataConDni,\s*!alumnoData\.dni\)/);
        expect(data).toMatch(/MAX_INTENTOS_DNI_INTERNO/);
        expect(data).toMatch(/error\.code === "ER_DUP_ENTRY"/);
        expect(data).toMatch(/PRIMARY/i);
        expect(data).toMatch(/SELECT dni_alumno FROM alumnos WHERE dni_alumno = \? FOR UPDATE/i);
        expect(data).toMatch(/dni:\s*dniAlumno/);
    });
});

describe("Registro gratuito · prevalidación de credenciales", () => {
    it("valida y repara la clave de ocho dígitos antes de enviar el correo al dueño", () => {
        const servicio = sinComentarios(leerSrc("Servicio/registro.gratuito.servicio.ts"));
        const data = sinComentarios(leerSrc("data/registro.gratuito.data.ts"));

        expect(servicio).toMatch(/dataLogin\.loginDataGenerico/);
        expect(servicio).toMatch(/cantidadDigitos:\s*8/);
        expect(servicio).toMatch(/dataRegistro\.actualizarContrasenaTemporal/);
        expect(servicio).toMatch(/validarYRepararCredencialesAlta/);
        expect(data).toMatch(/UPDATE usuarios SET contrasena = \? WHERE id_usuario = \? AND rol = 'usuario'/);
        expect(data).toMatch(/actualizarContrasenaTemporal:\s*tryCatchDatos\(actualizarContrasenaTemporal\)/);

        const inicioRegistro = servicio.indexOf('if (resRegistro.code === "REGISTRO_GRATUITO_OK"');
        const finRegistro = servicio.indexOf("return {\n            error: false", inicioRegistro);
        const flujoRegistro = servicio.slice(inicioRegistro, finRegistro);
        expect(flujoRegistro.indexOf("validarYRepararCredencialesAlta")).toBeGreaterThanOrEqual(0);
        expect(flujoRegistro.indexOf("validarYRepararCredencialesAlta")).toBeLessThan(
            flujoRegistro.indexOf("await enviarCorreo"),
        );
        expect(flujoRegistro).toMatch(/if \(!contrasenaValidada\)[\s\S]*?code: "ERROR_SERVIDOR"/);
        expect(flujoRegistro).toMatch(/inputs\.usuario, contrasenaValidada/);
    });
});

describe("Métricas de alumno · paginación del historial de asistencias", () => {
    it("envía limit y offset como texto en la consulta preparada", () => {
        const data = sinComentarios(leerSrc("data/metricas.alumnos.data.ts"));
        const inicio = data.indexOf("const asistenciasPorInscripcion");
        const fin = data.indexOf("\n};", inicio);
        const consulta = data.slice(inicio, fin);

        expect(consulta).toMatch(/LIMIT \? OFFSET \?/);
        expect(consulta).toMatch(
            /const valor\s*:\s*unknown\[\]\s*=\s*\[\s*id_inscripcion,\s*String\(limit\),\s*String\(offset\)\s*\]/,
        );
    });
});
