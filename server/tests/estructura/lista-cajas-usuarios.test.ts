import { leerSrc, sinComentarios } from "./helpers";

describe("Data · usuarios de apertura y cierre de caja", () => {
    const codigo = sinComentarios(leerSrc("data/listaCajas.data.ts"));

    it("usa los IDs guardados y recupera usuarios históricos desde auditoría", () => {
        expect(codigo).toMatch(/const usuarioCajaSql\s*=\s*\(/);
        expect(codigo).toMatch(/FROM historial h/);
        expect(codigo).toMatch(/h\.id_escuela\s*=\s*\$\{aliasCaja\}\.id_escuela/);
        expect(codigo).toMatch(/h\.modulo\s*=\s*'CAJA'/);
        expect(codigo).toMatch(/h\.id_registro\s*=\s*\$\{aliasCaja\}\.id_caja/);
        expect(codigo).toMatch(/INNER JOIN usuarios uh ON h\.id_usuario = uh\.id_usuario/);
    });

    it("aplica el respaldo en el listado y el arqueo del libro diario", () => {
        expect(codigo).toMatch(/usuarioCajaSql\("c", "ua", \["ABRIR"\]\)/);
        expect(codigo).toMatch(/usuarioCajaSql\("c", "uc", \["CERRAR", "CIERRE"\]\)/);
        expect(codigo.match(/\$\{USUARIO_APERTURA_SQL\}/g)).toHaveLength(2);
        expect(codigo.match(/\$\{USUARIO_CIERRE_SQL\}/g)).toHaveLength(2);
    });
});