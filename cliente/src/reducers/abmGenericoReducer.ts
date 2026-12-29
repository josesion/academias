import type { PaginacionProps } from "../tipadosTs/genericos";

interface EstadoListadoAbm {
    error: boolean;
    statuscode: number;
    code: string | null;
    message: string | null;
}

export interface EstadoAbmGenerico<TData> {
    actualizarGenerico: number;
    modal: boolean;
    modalEliminar: boolean;
    accionEliminar: string;
    textoboton: "Eliminar" | "Restaurar";
    estadoUrl: "activos" | "inactivos";
    tipoFormulario: "alta" | "modificar";
    carga: boolean;
    enProceso: boolean;
    cargandoFormulario: boolean;
    dataListado: TData[];
    errorsZod: Record<string, string | null>;
    errorGenerico: string | null;
    actualizarListado: number;
    estadoListado: EstadoListadoAbm;
    formData: Record<string, unknown>;
    barraPaginacion: PaginacionProps;
    filtroData: Record<string, unknown>;
}

interface ConfiguracionEstadoAbmGenerico {
    inicialFormData: Record<string, unknown>;
    paginacion: PaginacionProps;
    inicialFiltros: Record<string, unknown>;
}

type AccionAbmGenerico<TData> =
    | { type: "ACTUALIZAR_ESTADO"; payload: Partial<EstadoAbmGenerico<TData>> }
    | { type: "INCREMENTAR_ACTUALIZACION_GENERICA" }
    | { type: "INCREMENTAR_ACTUALIZACION_LISTADO" };

/** Crea el estado inicial del ABM con los valores definidos por su configuración. */
export const crearEstadoAbmGenerico = <TData,>(
    config: ConfiguracionEstadoAbmGenerico,
): EstadoAbmGenerico<TData> => ({
    actualizarGenerico: 0,
    modal: false,
    modalEliminar: false,
    accionEliminar: "",
    textoboton: "Eliminar",
    estadoUrl: "inactivos",
    tipoFormulario: "alta",
    carga: true,
    enProceso: false,
    cargandoFormulario: false,
    dataListado: [],
    errorsZod: {},
    errorGenerico: null,
    actualizarListado: 0,
    estadoListado: { error: false, statuscode: 0, code: null, message: null },
    formData: { ...config.inicialFormData },
    barraPaginacion: config.paginacion,
    filtroData: {
        ...config.inicialFiltros,
        estado: "activos",
        pagina: config.paginacion.pagina,
        limite: config.paginacion.limite,
    },
});

/** Aplica las actualizaciones y contadores del estado centralizado del ABM. */
export const reducirEstadoAbmGenerico = <TData,>(
    estado: EstadoAbmGenerico<TData>,
    accion: AccionAbmGenerico<TData>,
): EstadoAbmGenerico<TData> => {
    switch (accion.type) {
        case "ACTUALIZAR_ESTADO":
            return { ...estado, ...accion.payload };
        case "INCREMENTAR_ACTUALIZACION_GENERICA":
            return { ...estado, actualizarGenerico: estado.actualizarGenerico + 1 };
        case "INCREMENTAR_ACTUALIZACION_LISTADO":
            return { ...estado, actualizarListado: estado.actualizarListado + 1 };
    }
    return estado;
};