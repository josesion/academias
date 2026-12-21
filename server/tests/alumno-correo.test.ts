import { method as servicioAlumno } from "../src/Servicio/alumnos.servicios";
import { method as dataAlumno } from "../src/data/alumno.data";
import { altaAlumnoTransaccion } from "../src/data/alumno.data";
import { iudEntidadTransaction } from "../src/hooks/iudEntidadTRansaccion";
import { select } from "../src/utils/baseDatos";

jest.mock("../src/hooks/iudEntidadTRansaccion", () => ({
    iudEntidadTransaction: jest.fn()
}));

jest.mock("../src/utils/baseDatos", () => ({
    select: jest.fn()
}));

const selectMock = select as jest.Mock;
const transaccionMock = iudEntidadTransaction as jest.Mock;

describe("validación del correo al dar de alta un alumno", () => {
    beforeEach(() => {
        selectMock.mockReset();
        selectMock.mockResolvedValue([]);
        transaccionMock.mockReset();
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it("busca el correo normalizado en alumnos y cuentas de usuario", async () => {
        selectMock.mockResolvedValueOnce([{ id_usuario: 12, correo: "persona@example.com" }]);

        const resultado = await dataAlumno.verificarCorreoExistente(" Persona@Example.com ");
        const consulta = selectMock.mock.calls[0][0] as string;

        expect(resultado.code).toBe("USUARIO_CORREO_EXISTE");
        expect(consulta).toMatch(/LOWER\(TRIM\(.*email\)\)\s*=\s*LOWER\(TRIM\(\?\)\)/i);
        expect(consulta).toMatch(/FROM\s+usuarios/i);
        expect(consulta).toMatch(/LOWER\(TRIM\(.*usuario\)\)\s*=\s*LOWER\(TRIM\(\?\)\)/i);
        expect(consulta).not.toMatch(/INNER\s+JOIN/i);
    });

    it("rechaza el correo duplicado antes de insertar al alumno dentro de la transacción", async () => {
        const ejecutar = jest.fn(async (sql: string) => {
            if (/SELECT\s+1\s+FROM\s+alumnos/i.test(sql)) {
                return [[{ existe: 1 }], []];
            }
            if (/SELECT[\s\S]*pin_asistencia/i.test(sql)) return [[], []];
            if (/INSERT\s+INTO\s+usuarios/i.test(sql)) return [{ insertId: 25 }, []];
            return [[], []];
        });

        transaccionMock.mockImplementation(async (callback: (conn: { execute: typeof ejecutar }) => Promise<unknown>) => {
            try {
                const data = await callback({ execute: ejecutar });
                return { error: false, data, code: "TRANSACCION_OK" };
            } catch (error) {
                return {
                    error: true,
                    message: error instanceof Error ? error.message : "Error en transacción",
                    code: "TRANSACCION_FALLIDA"
                };
            }
        });

        const resultado = await altaAlumnoTransaccion({
            dni: "34567890",
            nombre: "Mariana",
            apellido: "Gonzalez",
            email: "persona@example.com",
            celular: "3875551234",
            es_menor: false,
            id_escuela: 1,
            id_usuario: 1,
            usuario: "persona@example.com"
        } as any);

        expect(resultado).toMatchObject({ error: true, code: "TRANSACCION_FALLIDA", message: "CORREO_EXISTENTE" });
        expect(ejecutar.mock.calls.some(([sql]) => /INSERT\s+INTO\s+usuarios/i.test(sql))).toBe(false);
    });

    it("traduce el rechazo transaccional por correo repetido a conflicto de negocio", async () => {
        jest.spyOn(dataAlumno, "verAlumnoExistente").mockResolvedValue({
            error: false,
            message: "No existe",
            code: "ALUMNO_NO_EXISTE"
        } as any);
        jest.spyOn(dataAlumno, "verificarCorreoExistente").mockResolvedValue({
            error: false,
            message: "No existe",
            code: "USUARIO_CORREO_NO_EXISTE"
        } as any);
        jest.spyOn(dataAlumno, "altaAlumnoTransaccion").mockResolvedValue({
            error: true,
            message: "CORREO_EXISTENTE",
            code: "TRANSACCION_FALLIDA"
        } as any);

        const resultado = await servicioAlumno.altaAlumno({
            dni: "34567890",
            nombre: "Mariana",
            apellido: "Gonzalez",
            email: "persona@example.com",
            celular: "3875551234",
            es_menor: false,
            id_escuela: 1,
            id_usuario: 1,
            usuario: "persona@example.com"
        } as any);

        expect(resultado).toMatchObject({ error: true, code: "CORREO_EXISTENTE" });
    });
});