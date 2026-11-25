const mockListarEntidad = jest.fn();

jest.mock("../../src/hooks/funcionListar", () => ({
    listarEntidad: mockListarEntidad,
}));

describe("asistencia.data — filtros del listado por rubro", () => {
    let asistenciaData: any;

    beforeAll(() => {
        asistenciaData = require("../../src/data/asistencia.data").method;
    });

    beforeEach(() => {
        jest.clearAllMocks();
        mockListarEntidad.mockResolvedValue({
            error: false,
            message: "Asistencias listadas.",
            data: [],
            paginacion: { pagina: 2, limite: 5, contadorPagina: 0 },
            code: "ASISTENCIAS_LISTED",
        });
    });

    /** Crea un conjunto estable de filtros de listado para cada rubro. */
    const filtros = (rubro_escuela: string, id_nivel: number | null) => ({
        id_escuela: 44,
        rubro_escuela,
        desde: "2026-02-01",
        hasta: "2026-02-28",
        dia_semana: "lunes",
        hora: "17:00",
        dni_profesor: "12345678",
        id_nivel,
        id_tipo_clase: 7,
        id_sala: 9,
        pagina: 2,
        limit: 5,
        offset: 5,
    });

    it("Gym genera la misma consulta con nivel vacío o seleccionado y mantiene los otros filtros", async () => {
        await asistenciaData.listadoAsistencias(filtros("gym", 3));
        const gymConNivel = mockListarEntidad.mock.calls[0][0];

        await asistenciaData.listadoAsistencias(filtros("gym", null));
        const gymSinNivel = mockListarEntidad.mock.calls[1][0];

        expect(gymConNivel.slqListado).toBe(gymSinNivel.slqListado);
        expect(gymConNivel.valores).toEqual(gymSinNivel.valores);
        expect(gymConNivel.slqListado).not.toContain("a.id_nivel = ?");
        expect(gymConNivel.slqListado).toContain("a.fecha BETWEEN ? AND ?");
        expect(gymConNivel.slqListado).toContain("a.dia_semana = ?");
        expect(gymConNivel.slqListado).toContain("a.hora_inicio = CAST(? AS TIME)");
        expect(gymConNivel.slqListado).toContain("a.dni_profesor = ?");
        expect(gymConNivel.slqListado).toContain("a.id_tipo_clase = ?");
        expect(gymConNivel.slqListado).toContain("hc.id_sala = ?");
        expect(gymConNivel.slqListado).toContain("LIMIT 5 OFFSET 5");
        expect(gymConNivel.valores).toEqual([
            44,
            "2026-02-01",
            "2026-02-28",
            "lunes",
            "17:00",
            "12345678",
            7,
            9,
        ]);
    });

    it("Baile conserva el filtro de nivel junto con los demás filtros", async () => {
        await asistenciaData.listadoAsistencias(filtros("baile", 3));
        const consulta = mockListarEntidad.mock.calls[0][0];

        expect(consulta.slqListado).toContain("a.id_nivel = ?");
        expect(consulta.valores).toEqual([
            44,
            "2026-02-01",
            "2026-02-28",
            "lunes",
            "17:00",
            "12345678",
            3,
            7,
            9,
        ]);
        expect(consulta.slqListado).toContain("LIMIT 5 OFFSET 5");
    });
});