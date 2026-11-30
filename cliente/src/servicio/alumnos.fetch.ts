import { PAGINA } from "./variables.globales";
import { apiFetch ,type ApiResponse  } from "../utils/apiFetch";

// Seccion de tipados Alumnos
import type * as TipadoAlumnos from "../tipadosTs/alumnos";

/**
 * Registra un alumno adulto o un menor con tutor; el backend devuelve el PIN generado.
 */
export const registroAlumno = async( parametro : TipadoAlumnos.RegistroResquest ) 
    :Promise<ApiResponse<TipadoAlumnos.UserData>> =>{
    const ruta  = `${PAGINA}api/registro_alumno`;
    const esMenor = parametro.es_menor === true || parametro.es_menor === "Menor";
    const tutor: TipadoAlumnos.TutorRegistro | undefined = esMenor ? {
        dni_tutor: parametro.tutor_dni || undefined,
        nombre: parametro.tutor_nombre || "",
        apellido: parametro.tutor_apellido || "",
        email: parametro["tutor.email"] || "",
        celular: parametro.tutor_celular || undefined,
        relacion_con_alumno: parametro.relacion_con_alumno || ""
    } : undefined;


    return await apiFetch( ruta , {
        method : "POST",
        body :{
            dni         : parametro.dni || undefined,
            nombre      : parametro.nombre,
            apellido    : parametro.apellido,
            email       : esMenor ? parametro.email || null : parametro.email,
            celular     : esMenor ? parametro.celular || null : parametro.celular,
            ...(esMenor ? { es_menor: true, tutor } : {})
        }
    });
}

/** Consulta si el correo pertenece a una cuenta existente y devuelve solo el resumen permitido. */
export const consultarCuentaExistente = async (
    parametros: TipadoAlumnos.ConsultaCuentaExistenteRequest
): Promise<ApiResponse<TipadoAlumnos.ConsultaCuentaExistenteResultado>> => {
    return await apiFetch(`${PAGINA}api/consultar_alumno_existente`, {
        method: "POST",
        body: parametros
    });
};

/** Vincula una cuenta ya existente a la academia autenticada. */
export const vincularCuentaExistente = async (
    parametros: TipadoAlumnos.VincularCuentaExistenteRequest
): Promise<ApiResponse<TipadoAlumnos.VincularCuentaExistenteResultado>> => {
    return await apiFetch(`${PAGINA}api/vincular_alumno_existente`, {
        method: "POST",
        body: parametros
    });
};

/**
 * Modifica los datos de un alumno existente mediante el DNI de la ruta.
 */
export const modAlumno = async(parametros : TipadoAlumnos.RegistroResquest )
:  Promise<ApiResponse<TipadoAlumnos.AlumnosResponse>> =>{
    const ruta = `${PAGINA}api/mod_alumno/${parametros.dni}`;
    const esMenor = parametros.es_menor === true || parametros.es_menor === "Menor";
    return await apiFetch( ruta ,{
        method : "PUT" ,
        body   :{
            dni         : parametros.dni,
            nombre      : parametros.nombre,
            apellido    : parametros.apellido,
            email       : parametros.email ?? null,
            celular     : parametros.celular ?? null,
            ...(esMenor ? {
                es_menor: true,
                tutor: {
                    dni_tutor: parametros.tutor_dni || undefined,
                    nombre: parametros.tutor_nombre || "",
                    apellido: parametros.tutor_apellido || "",
                    email: parametros["tutor.email"] || "",
                    celular: parametros.tutor_celular || undefined,
                    relacion_con_alumno: parametros.relacion_con_alumno || ""
                }
            } : {})
        }
    } );
}

/**
 * Da de baja o restaura un alumno usando su DNI.
 */
export const eliminarAlumno = async( parametro : TipadoAlumnos.bajaAlumno ) 
: Promise<ApiResponse<TipadoAlumnos.bajaAlumno>> =>{
    const { dni, estado } = parametro;
    const ruta = `${PAGINA}api/borrar_alumno/${dni}/${estado}`;
    return await apiFetch( ruta , {
        method : "DELETE"
    });
}

/**
 * Lista alumnos con paginación y filtros por DNI, nombre, apellido o email.
 */
export const listadoAlumnos = async( parametrosQuery : TipadoAlumnos.DataAlumnosListado & TipadoAlumnos.Paginacion,
    signal? : AbortSignal ) 
    : Promise<ApiResponse<TipadoAlumnos.AlumnosResponse[]>> =>{

    const parametrosConvertidos: Record<string, string> = {
        estado : parametrosQuery.estado,
        limit : parametrosQuery.limite.toString(),
        pagina : parametrosQuery.pagina.toString()
    };

    if (parametrosQuery.busqueda) parametrosConvertidos.busqueda = parametrosQuery.busqueda;
    if (parametrosQuery.apellido) parametrosConvertidos.apellido = parametrosQuery.apellido;
    if (parametrosQuery.nombre) parametrosConvertidos.nombre = parametrosQuery.nombre;

    if (parametrosQuery.email) {
        parametrosConvertidos.email = parametrosQuery.email;
    }

    if (parametrosQuery.dni) {
        parametrosConvertidos.dni = parametrosQuery.dni.toString();
    }

const rutaCompleta = `${PAGINA}api/listar_alumno?${new URLSearchParams(parametrosConvertidos).toString()}`;
    return await apiFetch( rutaCompleta , {
        method : "GET",
        signal: signal
    });
};

/**
 * Lista alumnos sin paginación, incluyendo la búsqueda unificada usada en inscripciones.
 */
export const listadoAlumnoSinPag = async ( parametros : TipadoAlumnos.DataAlumnosListado, signal? : AbortSignal)
: Promise<ApiResponse<TipadoAlumnos.AlumnosResponse[]>> =>{
     const parametrosFormateado: Record<string, string> = {
        estado      : parametros.estado
     };

     if (parametros.busqueda) parametrosFormateado.busqueda = parametros.busqueda;

     // Agregar email como filtro principal si está presente
     if (parametros.email) {
        parametrosFormateado.email = parametros.email;
     }

     // Mantener DNI como filtro adicional para compatibilidad
     if (parametros.dni) {
        parametrosFormateado.dni = parametros.dni.toString();
     }

     const rutaCompleta = `${PAGINA}api/listar_alumno_sin_pag?${ new URLSearchParams(parametrosFormateado).toString() }`; 

     return await apiFetch( rutaCompleta , {
        method : "GET",
        signal : signal
     });
};