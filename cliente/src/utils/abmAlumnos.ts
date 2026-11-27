//Seccion de tipado-----------------------------------------
import type { InputsPropsBuscador } from "../componentes/generales/Buscadores/Buscador";
import type { InputsPropsFormulario } from "../componentes/generales/Formulario/Formulario";
import type { AlumnosResponse } from "../tipadosTs/alumnos";

//Seccion de servicios--------------------------------------
import { registroAlumno , listadoAlumnos, modAlumno , eliminarAlumno} from "../servicio/alumnos.fetch";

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

    return useAbmGenerico<AlumnosResponse>(config);
}