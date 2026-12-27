import fs from "fs";
import path from "path";

import {
    RUTA_SRC,
    existeRuta,
    leerSrc,
    listarRecursivo,
    listarTs,
} from "./helpers";

/**
 * Verifica el layout descrito en `AGENTS.md`: capas por carpeta, archivos base,
 * hooks genéricos, crons y artefactos de compilación. Todo se descubre leyendo
 * `src/`, sin listas de archivos por dominio.
 */
describe("Layout · capas y archivos base", () => {
    const CAPAS = [
        "config",
        "controladores",
        "data",
        "hooks",
        "logs",
        "middleware",
        "respuestas",
        "rutas",
        "scripts",
        "Servicio",
        "squemas",
        "tiempoReal",
        "tipados",
        "utils",
    ];

    it.each(CAPAS)("existe la capa src/%s", (carpeta) => {
        const ruta = path.join(RUTA_SRC, carpeta);
        expect(fs.existsSync(ruta)).toBe(true);
        expect(fs.statSync(ruta).isDirectory()).toBe(true);
    });

    it("no hay carpetas desconocidas dentro de src/", () => {
        const carpetas = fs
            .readdirSync(RUTA_SRC, { withFileTypes: true })
            .filter((entrada) => entrada.isDirectory())
            .map((entrada) => entrada.name)
            .sort();

        const desconocidas = carpetas.filter(
            (carpeta) => !CAPAS.includes(carpeta),
        );

        expect(desconocidas).toEqual([]);
    });

    it("la capa de servicios se llama `Servicio` con S mayúscula", () => {
        const entradas = fs.readdirSync(RUTA_SRC);
        expect(entradas).toContain("Servicio");
        expect(entradas).not.toContain("servicio");
        expect(entradas).not.toContain("servicios");
    });

    it.each(["app.ts", "index.ts", "bd.ts", "data-source.ts"])(
        "existe el archivo base src/%s",
        (archivo) => {
            expect(existeRuta(path.join("src", archivo))).toBe(true);
        },
    );

    it("existen los hooks genéricos documentados en AGENTS.md", () => {
        const hooks = listarTs("hooks");
        expect(hooks).toEqual(
            expect.arrayContaining([
                "iudEntidad.ts",
                "buscarExistenteEntidad.ts",
                "iudEntidadTRansaccion.ts",
                "funcionListar.ts",
                "funcionListarSinPag.ts",
            ]),
        );
    });

    it("existen los crons y el runner de migraciones de src/scripts", () => {
        expect(listarTs("scripts")).toEqual(
            expect.arrayContaining([
                "migrar.ts",
                "purgaHistorial.cron.ts",
                "purgaLogs.cron.ts",
                "vencerInscripciones.cron.ts",
                "vencimientoSuscripciones.cron.ts",
            ]),
        );
    });

    it("existe consultas.data/baseD.sql y migrar.ts registra en migraciones_aplicadas", () => {
        expect(existeRuta("consultas.data/baseD.sql")).toBe(true);
        expect(existeRuta("src/scripts/migrar.ts")).toBe(true);
        expect(leerSrc("scripts/migrar.ts")).toContain("migraciones_aplicadas");
    });

    it("no hay artefactos .js/.js.map fuera de src/squemas", () => {
        const artefactos = listarRecursivo("src").filter(
            (archivo) => archivo.endsWith(".js") || archivo.endsWith(".js.map"),
        );

        const fueraDeSquemas = artefactos.filter(
            (archivo) => !archivo.startsWith("squemas/"),
        );

        expect(fueraDeSquemas).toEqual([]);
    });

    it("cada .js stale de src/squemas tiene su .ts correspondiente", () => {
        const artefactos = listarRecursivo("src/squemas").filter((archivo) =>
            archivo.endsWith(".js"),
        );

        const sinFuente = artefactos.filter(
            (archivo) =>
                !existeRuta(
                    path.join("src/squemas", archivo.replace(/\.js$/, ".ts")),
                ),
        );

        expect(sinFuente).toEqual([]);
    });
});
