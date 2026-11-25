/**
 * @fileoverview Verifica que las métricas de asistencia seleccionen la fuente
 * de horarios correspondiente al rubro autenticado.
 */

const mockDataMetricas = {
    encabezadoClases: jest.fn(),
    encabezadoClasesGym: jest.fn(),
    asistenciaClases: jest.fn(),
    asistenciaClasesGym: jest.fn(),
};
const mockDataAsistencia = {
    horariosConAsistencias: jest.fn(),
    horariosConAsistenciasGym: jest.fn(),
};

jest.mock('../../src/data/metricas.data', () => ({
    method: mockDataMetricas,
}));

jest.mock('../../src/data/caja.data', () => ({
    method: {
        idCajaAbierta: jest.fn(),
        metricasPrincipal: jest.fn(),
    },
}));

jest.mock('../../src/data/asistencia.data', () => ({
    method: mockDataAsistencia,
}));

jest.mock('../../src/data/inscripciones.data', () => ({ method: {} }));
jest.mock('../../src/data/horarios.data', () => ({ method: {} }));
jest.mock('../../src/data/horarios_gym.data', () => ({ method: {} }));
jest.mock('../../src/data/usuario.data', () => ({ method: {} }));

describe('Métricas de asistencia según rubro', () => {
    let servicioMetricas: any;

    beforeAll(() => {
        servicioMetricas = require('../../src/Servicio/metricas.servicio').method;
    });

    beforeEach(() => {
        jest.clearAllMocks();
        mockDataMetricas.encabezadoClases.mockResolvedValue({
            error: true,
            message: 'No hay clases de Baile en curso',
            code: 'NO_ACTIVE_ENCABEZADO_CLASES',
        });
    });

    it('usa las consultas Gym para las clases en curso y sus alumnos', async () => {
        mockDataMetricas.encabezadoClasesGym.mockResolvedValue({
            error: false,
            message: 'Clases Gym listadas',
            data: [{
                id_clase: 41,
                nombre_clase: 'Spinning',
                horario: '18:00 - 19:00',
                nombre_profesor: 'Ana Pérez',
                sala: 'Sala 1',
            }],
            code: 'ENCABEZADO_CLASES_LISTED',
        });
        mockDataMetricas.asistenciaClasesGym.mockResolvedValue({
            error: false,
            message: 'Asistencias listadas',
            data: [{
                id_horario_clase: 41,
                nombre: 'Luis',
                apellido: 'Gómez',
                estado: 'presente',
            }],
            code: 'ASISTENCIAS_LISTED',
        });

        const resultado = await servicioMetricas.asistenciaClases({
            id_escuela: 7,
            tipo: 'basico',
            rubro_escuela: 'gym',
        });

        expect(mockDataMetricas.encabezadoClasesGym).toHaveBeenCalledWith(7);
        expect(mockDataMetricas.asistenciaClasesGym).toHaveBeenCalledWith([41], 7);
        expect(mockDataMetricas.encabezadoClases).not.toHaveBeenCalled();
        expect(mockDataMetricas.asistenciaClases).not.toHaveBeenCalled();
        expect(resultado.data?.[0]).toMatchObject({
            id_clase: 41,
            alumnos: [{ nombre: 'Luis', apellido: 'Gómez' }],
        });
    });

    it('mantiene las consultas actuales para Baile', async () => {
        mockDataMetricas.encabezadoClases.mockResolvedValue({
            error: false,
            message: 'Clases listadas',
            data: [{
                id_clase: 12,
                nombre_clase: 'Salsa',
                horario: '18:00 - 19:00',
                nombre_profesor: 'Juan Pérez',
                sala: 'Sala A',
            }],
            code: 'ENCABEZADO_CLASES_LISTED',
        });
        mockDataMetricas.asistenciaClases.mockResolvedValue({
            error: false,
            message: 'Asistencias listadas',
            data: [{
                id_horario_clase: 12,
                nombre: 'Marta',
                apellido: 'López',
                estado: 'presente',
            }],
            code: 'ASISTENCIAS_LISTED',
        });

        const resultado = await servicioMetricas.asistenciaClases({
            id_escuela: 7,
            tipo: 'basico',
            rubro_escuela: 'baile',
        });

        expect(mockDataMetricas.encabezadoClases).toHaveBeenCalledWith(7);
        expect(mockDataMetricas.asistenciaClases).toHaveBeenCalledWith([12]);
        expect(mockDataMetricas.encabezadoClasesGym).not.toHaveBeenCalled();
        expect(mockDataMetricas.asistenciaClasesGym).not.toHaveBeenCalled();
        expect(resultado.data?.[0]).toMatchObject({
            id_clase: 12,
            alumnos: [{ nombre: 'Marta', apellido: 'López' }],
        });
    });

    it('usa la consulta Gym para el listado de horarios del día', async () => {
        mockDataAsistencia.horariosConAsistenciasGym.mockResolvedValue({
            error: false,
            message: 'Horarios listados',
            data: [{
                id_horario_clase: 41,
                hora_inicio: '18:00',
                hora_fin: '19:00',
                dia_semana: 'lunes',
                nivel: 'Sin nivel',
                tipo_clase: 'Spinning',
                profesor: 'Ana Pérez',
                sala: 'Sala 1',
                dni_alumno: 123,
                nombre_alumno: 'Luis Gómez',
            }],
            code: 'HORARIOS_ASISTENCIA_LISTED',
        });

        const servicioAsistencia = require('../../src/Servicio/asistencia.servicio').method;
        const resultado = await servicioAsistencia.horariosAsistencia({
            id_escuela: 7,
            fecha: '2026-11-24',
            rubro_escuela: 'gym',
        });

        expect(mockDataAsistencia.horariosConAsistenciasGym).toHaveBeenCalledWith({
            id_escuela: 7,
            fecha: '2026-11-24',
            rubro_escuela: 'gym',
        });
        expect(mockDataAsistencia.horariosConAsistencias).not.toHaveBeenCalled();
        expect(resultado.data?.[0]).toMatchObject({
            id_horario_clase: 41,
            alumnos: [{ dni_alumno: 123, nombre_completo: 'Luis Gómez' }],
        });
    });
});