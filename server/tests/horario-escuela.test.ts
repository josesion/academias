import { method as metricasAlumnoData } from "../src/data/metricas.alumnos.data";
import { select } from "../src/utils/baseDatos";

jest.mock("../src/utils/baseDatos", () => ({
    select: jest.fn(),
}));

const selectMock = select as jest.Mock;

describe("horario de escuela por rubro", () => {
    beforeEach(() => {
        selectMock.mockReset();
    });

    it("consulta horarios_gym para escuelas Gym y adapta el resultado al contrato de alumnos", async () => {
        const horarioGym = {
            id: 12,
            dia_semana: "lunes",
            hora_inicio: "09:00:00",
            hora_fin: "10:00:00",
            tipo_clase: "Funcional",
            nivel: "",
            nombre_profesor: "Ana Pérez",
            sala: "Sala principal",
            estado: "activos",
        };
        selectMock
            .mockResolvedValueOnce([{ rubro: "gym" }])
            .mockResolvedValueOnce([horarioGym]);

        const respuesta = await metricasAlumnoData.horarioEscuela(7);

        expect(selectMock).toHaveBeenCalledTimes(2);
        expect(selectMock.mock.calls[1][0]).toMatch(/FROM\s+horarios_gym/i);
        expect(selectMock.mock.calls[1][0]).not.toMatch(/FROM\s+horarios_clases/i);
        expect(selectMock.mock.calls[1][0]).toMatch(/hg\.estado\s*=\s*'activos'/i);
        expect(selectMock.mock.calls[1][0]).toMatch(/hg\.vigente\s*=\s*TRUE/i);
        expect(selectMock.mock.calls[1][0]).toMatch(/s\.estado\s*=\s*'activos'/i);
        expect(selectMock.mock.calls[1][0]).toMatch(/s\.vigente\s*=\s*TRUE/i);
        expect(respuesta.data).toEqual([horarioGym]);
    });

    it("conserva horarios_clases para escuelas que no son Gym", async () => {
        const horarioBaile = {
            id: 18,
            dia_semana: "martes",
            hora_inicio: "18:00:00",
            hora_fin: "19:00:00",
            tipo_clase: "Salsa",
            nivel: "Inicial",
            nombre_profesor: "Luis Díaz",
            sala: "Salón A",
            estado: "activos",
        };
        selectMock
            .mockResolvedValueOnce([{ rubro: "baile" }])
            .mockResolvedValueOnce([horarioBaile]);

        const respuesta = await metricasAlumnoData.horarioEscuela(9);

        expect(selectMock).toHaveBeenCalledTimes(2);
        expect(selectMock.mock.calls[1][0]).toMatch(/FROM\s+horarios_clases/i);
        expect(selectMock.mock.calls[1][0]).toMatch(/h\.estado\s*=\s*'activos'/i);
        expect(selectMock.mock.calls[1][0]).toMatch(/h\.vigente\s*=\s*TRUE/i);
        expect(selectMock.mock.calls[1][0]).toMatch(/s\.estado\s*=\s*'activos'/i);
        expect(selectMock.mock.calls[1][0]).toMatch(/s\.vigente\s*=\s*TRUE/i);
        expect(respuesta.data).toEqual([horarioBaile]);
    });
});

describe("clases programadas del alumno", () => {
    beforeEach(() => {
        selectMock.mockReset();
    });

    it("consulta las clases activas de todos los días para las escuelas del alumno", async () => {
        const clases = [
            { id_escuela: 3, dia_semana: "lunes", hora: "09:00 - 10:00" },
            { id_escuela: 8, dia_semana: "jueves", hora: "18:00 - 19:00" },
        ];
        selectMock.mockResolvedValueOnce(clases);

        const respuesta = await metricasAlumnoData.obtenerClasesEscuelasProgramadas(12345);
        const [consulta, valores] = selectMock.mock.calls[0];

        expect(selectMock).toHaveBeenCalledTimes(1);
        expect(consulta).toMatch(/hc\.dia_semana\s+AS\s+dia_semana/i);
        expect(consulta).not.toMatch(/hc\.dia_semana\s*=\s*\?/i);
        expect(consulta).toMatch(/ae\.estado\s*=\s*'activos'/i);
        expect(consulta).toMatch(/hc\.estado\s*=\s*'activos'/i);
        expect(consulta).toMatch(/hc\.vigente\s*=\s*TRUE/i);
        expect(valores).toEqual([12345, 12345]);
        expect(respuesta.data).toEqual(clases);
    });

    it("incluye horarios de escuelas Gym además de clases regulares", async () => {
        const clases = [
            {
                id_escuela: 3,
                dia_semana: "lunes",
                hora: "09:00 - 10:00",
                academia: "Academia Ritmo del Norte",
            },
            {
                id_escuela: 8,
                dia_semana: "martes",
                hora: "18:00 - 19:00",
                academia: "Gym Power Fit",
            },
        ];
        selectMock.mockResolvedValueOnce(clases);

        const respuesta = await metricasAlumnoData.obtenerClasesEscuelasProgramadas(12345);
        const [consulta, valores] = selectMock.mock.calls[0];

        expect(consulta).toMatch(/JOIN\s+horarios_clases/i);
        expect(consulta).toMatch(/JOIN\s+horarios_gym/i);
        expect(consulta).toMatch(/UNION\s+ALL/i);
        expect(consulta).toMatch(/LOWER\(e\.rubro\)\s*=\s*'gym'/i);
        expect(consulta).toMatch(/hg\.estado\s*=\s*'activos'/i);
        expect(consulta).toMatch(/hg\.vigente\s*=\s*TRUE/i);
        expect(valores).toEqual([12345, 12345]);
        expect(respuesta.data).toEqual(clases);
    });
});