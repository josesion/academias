import { useRef, useState, type ChangeEvent, type FormEvent } from "react";

//Seccion de tipado-----------------------------------------
import type { InputsPropsBuscador } from "../componentes/generales/Buscadores/Buscador";
import type { InputsPropsFormulario } from "../componentes/generales/Formulario/Formulario";
import type { AlumnosResponse, ConsultaCuentaExistenteResultado } from "../tipadosTs/alumnos";

//Seccion de servicios--------------------------------------
import {
    registroAlumno,
    listadoAlumnos,
    modAlumno,
    eliminarAlumno,
    consultarCuentaExistente,
    vincularCuentaExistente
} from "../servicio/alumnos.fetch";

import { useAbmGenerico } from "../hooks/useAbmGenerico";

// Datos para filtrar alumnos por DNI, nombre, apellido o correo.
const inputsFiltro  : InputsPropsBuscador[] =[
    {
        name: "dni",
        label: "DNI",
        type: "text",
        placeholder: "Ingrese DNI",
        value: ""
    },
    {
        name: "nombre",
        label: "Nombre",
        type: "text",
        placeholder: "Ingrese nombre",
        value: ""
    },
    {
        name: "apellido",
        label: "Apellido alumno",
        type: "text",
        placeholder: "Ingrese Apellido",
        value: ""
    },
    {
        name: "email",
        label: "Correo electrónico",
        type: "email",
        placeholder: "Ingrese correo electrónico",
        value: ""
    }
    
]

// Datos para el formulario de alta de alumnos adultos y menores.
const inputsAlumnos : InputsPropsFormulario[] = [
    {
        name: "email",
        label: "Correo del alumno",
        type: "email",
        placeholder: "ejemplo@correo.com",
        value: "",
        readonly: false,
        columnGroup: 1,
        contactPanel: true,
        hint: "Adultos: correo de acceso. Menores: contacto propio opcional."
    },
    {
        name: "apellido",
        label: "Apellido",
        type: "text",
        placeholder: "Ingrese Apellido",
        value: "",
        readonly: false,
        columnGroup: 1
    },
    {
        name: "dni",
        label: "DNI del alumno",
        type: "text",
        placeholder: "Ingrese Dni (opcional)",
        value: "",
        readonly: false,
        fullWidth: true,
        hint: "Opcional. En menores sin DNI se generará uno interno."
    },
    {
        name: "nombre",
        label: "Nombre",
        type: "text",
        placeholder: "Ingrese Nombres",
        value: "",
        readonly: false,
        columnGroup: 1
    },
    {
        name: "celular",
        label: "Celular",
        type: "tel",
        placeholder: "+54 9 11 1234-5678",
        value: "",
        readonly: false,
        columnGroup: 1,
        contactPanel: true
    },
    {
        name: "es_menor",
        label: "Es menor",
        type: "checkbox",
        value: false,
        readonly: false,
        fullWidth: true,
        checkboxPanel: true
    },
    {
        name: "tutor_nombre",
        label: "Nombre del tutor",
        type: "text",
        placeholder: "Ingrese el nombre del tutor",
        value: "",
        readonly: false,
        sectionDivider: "Datos del tutor"
    },
    {
        name: "tutor_apellido",
        label: "Apellido del tutor",
        type: "text",
        placeholder: "Ingrese el apellido del tutor",
        value: "",
        readonly: false,
        fullWidth: true
    },
    {
        name: "tutor_dni",
        label: "DNI del tutor",
        type: "text",
        placeholder: "Opcional",
        value: "",
        readonly: false,
        fullWidth: true
    },
    {
        name: "relacion_con_alumno",
        label: "Relación con el menor",
        type: "text",
        placeholder: "Madre, padre, tutor...",
        value: "",
        readonly: false,
        fullWidth: true
    },
    {
        name: "tutor.email",
        label: "Correo del tutor",
        type: "email",
        placeholder: "correo@ejemplo.com",
        value: "",
        readonly: false,
        columnGroup: 2
    },
    {
        name: "tutor_celular",
        label: "Celular del tutor",
        type: "tel",
        placeholder: "+54 9 11 1234-5678",
        value: "",
        readonly: false,
        columnGroup: 2
    },
    {
        name: "pin_asistencia",
        type: "text",
        placeholder: "",
        value: "",
        readonly: true,
        columnGroup: 2,
        contactPanel: true,
        hint: "Se generará automáticamente un PIN de 4 dígitos."
    }
];

/** Mapea los datos del listado al formato del formulario para modificar un alumno. */
const mapAlumnoForm =( dataM : any) =>({
    dni: dataM.Dni || "",
    es_menor: dataM.es_menor === true || Number(dataM.es_menor) === 1,
    apellido: dataM.Apellido,
    nombre: dataM.Nombre,
    email: dataM.email || dataM.Email || "",
    celular: dataM.Celular || "",
    pin_asistencia: dataM.pin_asistencia || "",
    tutor_dni: dataM.tutor_dni || "",
    tutor_nombre: dataM.tutor_nombre || "",
    tutor_apellido: dataM.tutor_apellido || "",
    "tutor.email": dataM.tutor_email || "",
    tutor_celular: dataM.tutor_celular || "",
    relacion_con_alumno: dataM.relacion_con_alumno || ""
});

/** Mapea los datos de un alumno para darlo de baja mediante su DNI. */
const mapAlumnoEliminar =( data : any) =>({
    dni: String(data.Dni || data.dni_alumno || "")
});

const mapTextoEliminar = (dataE: any) => 
    `El estado del alumno "${dataE.Nombre} ${dataE.Apellido}" (DNI: ${dataE.Dni}) cambiará.`;

/** Notifica a las vistas abiertas que se actualice el listado de alumnos. */
const notificarListadoAlumnosActualizado = () => {
    try {
        const canalComunicacion = new BroadcastChannel("Alumno_canal");
        canalComunicacion.postMessage("actualizar");
        canalComunicacion.close();
    } catch (error) {
        console.error("No se pudo actualizar el listado de alumnos.", error);
    }
};



// Inicio del hook para logia abm alumnos
export const useAbmAlumnos = () =>{ 
// contexto
//const { rol } = useContext( RutasProtegidasContext );  


const config = {
    recursoSingular : "Alumno",
    tituloPagina: "Mis Alumnos",

    servicios : {
        registro : registroAlumno,
        modificar : modAlumno,
        eliminar : eliminarAlumno,
        listado : listadoAlumnos
    },
    inputsFormulario : inputsAlumnos,
    inputsFiltro : inputsFiltro,
    
    inicialFormData :{
        dni: '',
        es_menor: false,
        apellido: '',
        nombre: '',
        email: '',
        celular: "",
        pin_asistencia: "",
        tutor_dni: "",
        tutor_nombre: "",
        tutor_apellido: "",
        "tutor.email": "",
        tutor_celular: "",
        relacion_con_alumno: ""
    },

    estados: ["activos", "inactivos"],

    paginacion : { 
        pagina : 1,
        limite : 6,
        contadorPagina : 0
    },

    inicialFiltros : { 
        dni: "",
        nombre: "",
        email : "", 
        apellido : "" 
    },

    mapDeFormulario : mapAlumnoForm, 
    mapDataEliminar : mapAlumnoEliminar, 
    mapTextoEliminar: mapTextoEliminar 
}

    const abm = useAbmGenerico<AlumnosResponse>(config);
    const [cuentaAdultoExistente, setCuentaAdultoExistente] = useState<Extract<
        ConsultaCuentaExistenteResultado,
        { tipo: "alumno_existente" }
    > | null>(null);
    const [cuentaTutorExistente, setCuentaTutorExistente] = useState<Extract<
        ConsultaCuentaExistenteResultado,
        { tipo: "tutor_existente" }
    > | null>(null);
    const [menorSeleccionadoId, setMenorSeleccionadoId] = useState<string | null>(null);
    const [estadoVinculoAdulto, setEstadoVinculoAdulto] = useState<"confirmar" | "error" | "exito" | "ya_vinculado" | null>(null);
    const [mensajeVinculoAdulto, setMensajeVinculoAdulto] = useState<string | null>(null);
    const [estadoVinculoMenor, setEstadoVinculoMenor] = useState<"seleccionar" | "error" | "exito" | null>(null);
    const [mensajeVinculoMenor, setMensajeVinculoMenor] = useState<string | null>(null);
    const [errorConsultaCuenta, setErrorConsultaCuenta] = useState<string | null>(null);
    const [cargandoConsultaCuenta, setCargandoConsultaCuenta] = useState(false);
    const [estadoConsultaCuenta, setEstadoConsultaCuenta] = useState<"inicial" | "buscando" | "existe" | "no_existe" | "error">("inicial");
    const [cargandoVinculoAdulto, setCargandoVinculoAdulto] = useState(false);
    const [cargandoVinculoMenor, setCargandoVinculoMenor] = useState(false);
    const [emailCuentaConsultada, setEmailCuentaConsultada] = useState("");
    const solicitudConsultaActual = useRef(0);
    const vinculoEnCurso = useRef(false);

    const limpiarEstadoCuentaExistente = () => {
        solicitudConsultaActual.current += 1;
        setCuentaAdultoExistente(null);
        setCuentaTutorExistente(null);
        setMenorSeleccionadoId(null);
        setEstadoVinculoAdulto(null);
        setMensajeVinculoAdulto(null);
        setEstadoVinculoMenor(null);
        setMensajeVinculoMenor(null);
        setErrorConsultaCuenta(null);
        setEstadoConsultaCuenta("inicial");
        setCargandoConsultaCuenta(false);
        setEmailCuentaConsultada("");
    };

    const handleConsultarCuentaExistente = async (emailIngresado: string, tipoAlta: "adulto" | "menor") => {
        const email = emailIngresado.trim();
        if (email.length < 6) return;
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            setErrorConsultaCuenta("Ingresá un correo válido para buscar la cuenta.");
            setEstadoConsultaCuenta("error");
            return;
        }

        const idSolicitud = solicitudConsultaActual.current + 1;
        solicitudConsultaActual.current = idSolicitud;
        setCargandoConsultaCuenta(true);
        setCuentaAdultoExistente(null);
        setCuentaTutorExistente(null);
        setMenorSeleccionadoId(null);
        setEstadoVinculoAdulto(null);
        setMensajeVinculoAdulto(null);
        setEstadoVinculoMenor(null);
        setMensajeVinculoMenor(null);
        setErrorConsultaCuenta(null);
        setEstadoConsultaCuenta("buscando");
        setEmailCuentaConsultada(email);

        try {
            const consulta = await consultarCuentaExistente({ email, tipoAlta });
            if (idSolicitud !== solicitudConsultaActual.current) return;
            if (consulta.error) {
                setErrorConsultaCuenta(consulta.message);
                setEstadoConsultaCuenta("error");
                return;
            }

            if (consulta.data.tipo === "alumno_existente") {
                if (tipoAlta !== "adulto") {
                    setErrorConsultaCuenta("La respuesta de búsqueda no coincide con el tipo de alumno seleccionado.");
                    setEstadoConsultaCuenta("error");
                    return;
                }
                setCuentaAdultoExistente(consulta.data);
                setEstadoVinculoAdulto(consulta.data.yaVinculado ? "ya_vinculado" : "confirmar");
                setEstadoConsultaCuenta("existe");
                return;
            }

            if (consulta.data.tipo === "tutor_existente") {
                if (tipoAlta !== "menor") {
                    setErrorConsultaCuenta("La respuesta de búsqueda no coincide con el tipo de alumno seleccionado.");
                    setEstadoConsultaCuenta("error");
                    return;
                }
                setCuentaTutorExistente(consulta.data);
                setEstadoVinculoMenor("seleccionar");
                setEstadoConsultaCuenta("existe");
                return;
            }

            setEstadoConsultaCuenta("no_existe");
        } catch {
            if (idSolicitud !== solicitudConsultaActual.current) return;
            setErrorConsultaCuenta("No se pudo consultar la cuenta. Intentá nuevamente.");
            setEstadoConsultaCuenta("error");
        } finally {
            if (idSolicitud === solicitudConsultaActual.current) {
                setCargandoConsultaCuenta(false);
            }
        }
    };

    const handleSubmit = async (evento: FormEvent<HTMLFormElement>) => {
        return await abm.handleSubmit(evento);
    };

    const handleVincularAdulto = async () => {
        if (!cuentaAdultoExistente || vinculoEnCurso.current) return;

        vinculoEnCurso.current = true;
        setCargandoVinculoAdulto(true);
        setMensajeVinculoAdulto(null);

        try {
            const resultado = await vincularCuentaExistente({
                email: emailCuentaConsultada,
                tipoAlta: "adulto"
            });

            if (resultado.error) {
                setEstadoVinculoAdulto("error");
                setMensajeVinculoAdulto(resultado.message);
                return;
            }

            setEstadoVinculoAdulto("exito");
            setMensajeVinculoAdulto(resultado.message);

            notificarListadoAlumnosActualizado();
        } catch {
            setEstadoVinculoAdulto("error");
            setMensajeVinculoAdulto("No se pudo completar el vínculo. Intentá nuevamente.");
        } finally {
            vinculoEnCurso.current = false;
            setCargandoVinculoAdulto(false);
        }
    };

    const handleSeleccionarMenor = (id: string) => {
        setMenorSeleccionadoId(id);
        if (estadoVinculoMenor === "error") {
            setEstadoVinculoMenor("seleccionar");
            setMensajeVinculoMenor(null);
        }
    };

    const handleVincularMenor = async () => {
        if (!cuentaTutorExistente || !menorSeleccionadoId || vinculoEnCurso.current) return;
        const menorElegido = cuentaTutorExistente.menores.find((menor) => menor.id === menorSeleccionadoId);
        if (!menorElegido || menorElegido.yaVinculado) return;

        vinculoEnCurso.current = true;
        setCargandoVinculoMenor(true);
        setMensajeVinculoMenor(null);

        try {
            const resultado = await vincularCuentaExistente({
                email: emailCuentaConsultada,
                tipoAlta: "menor",
                id_alumno: menorSeleccionadoId
            });

            if (resultado.error) {
                setEstadoVinculoMenor("error");
                setMensajeVinculoMenor(resultado.message);
                return;
            }

            setEstadoVinculoMenor("exito");
            setMensajeVinculoMenor(resultado.message);
            notificarListadoAlumnosActualizado();
        } catch {
            setEstadoVinculoMenor("error");
            setMensajeVinculoMenor("No se pudo completar el vínculo. Intentá nuevamente.");
        } finally {
            vinculoEnCurso.current = false;
            setCargandoVinculoMenor(false);
        }
    };

    const handleChangeFormulario = (evento: ChangeEvent<HTMLInputElement>) => {
        if (evento.target.name === "email" || evento.target.name === "tutor.email") {
            limpiarEstadoCuentaExistente();
        }
        abm.handleChangeFormulario(evento);
    };

    const handleCancelar = () => {
        limpiarEstadoCuentaExistente();
        abm.handleCancelar();
    };

    const handleAgregar = (datosIniciales: Record<string, unknown> = {}) => {
        limpiarEstadoCuentaExistente();
        abm.handleAgragar(datosIniciales);
    };

    const handleAgregarNuevoHijo = (emailTutor: string) => {
        limpiarEstadoCuentaExistente();
        abm.handleAgragar({ es_menor: true, "tutor.email": emailTutor });
    };

    const handleCerrarVinculo = () => {
        limpiarEstadoCuentaExistente();
        abm.handleCancelar();
    };

    const handleCancelarResumen = () => {
        limpiarEstadoCuentaExistente();
    };

    return {
        ...abm,
        handleSubmit,
        handleConsultarCuentaExistente,
        estadoConsultaCuenta,
        handleChangeFormulario,
        handleCancelar,
        handleAgragar: handleAgregar,
        cuentaAdultoExistente,
        estadoVinculoAdulto,
        mensajeVinculoAdulto,
        errorConsultaCuenta,
        cargandoConsultaCuenta,
        cargandoVinculoAdulto,
        cuentaTutorExistente,
        menorSeleccionadoId,
        estadoVinculoMenor,
        mensajeVinculoMenor,
        cargandoVinculoMenor,
        handleVincularAdulto,
        handleSeleccionarMenor,
        handleVincularMenor,
        handleAgregarNuevoHijo,
        handleCerrarVinculo,
        handleCancelarResumen
    };
}