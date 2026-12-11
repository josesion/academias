
//------------------------------------------------------------------------//
import { useContext } from "react";

//Seccion de contexto---------------------------------------
import { RutasProtegidasContext } from "../contexto/protectRutas";

//Seccion de servicios--------------------------------------
import { useInscipcion } from "../hooks/Inscripciones/inscripcion";
import { listadoAlumnos , listadoAlumnoSinPag } from "../servicio/alumnos.fetch";
import { listadoPlanesUsuarios , listadoPlaneSinPag} from "../servicio/planes.usuarios";
import { incripcion } from "../servicio/inscripciones.fetch";
import { registrarMovimientoCaja, obtenerIdCaja, abrirCaja, cerrarCaja, listadoTipoCuentas } from "../servicio/caja.fetch";
import { buscarInscripcionCategoria } from "../servicio/categoria.caja.fetch";
import { listadoCategoriaCaja } from "../servicio/caja.fetch";
import { cuentasSesion } from "../servicio/caja.fetch";

export const useIncripcionesUsuarios = () =>{
    const { rol } = useContext( RutasProtegidasContext );

    const config = {

        usuario    : rol?.usuario || "Usuario",
      
        servicios : {
            listaAlumnosPaginado : listadoAlumnos,
            listaPlanPaginado    : listadoPlanesUsuarios,
            listadoAlumnosBusqueda : listadoAlumnoSinPag,
            listadoPlanesBusqueda  : listadoPlaneSinPag,
            listadoCategoriaCaja     : listadoCategoriaCaja,
            listadoTipoCuentas : listadoTipoCuentas,
            abrirCaja : abrirCaja,
            cerrarCaja : cerrarCaja,
            metodoInscripcion     : incripcion,
            registroMovimiento    : registrarMovimientoCaja,
            inscripcionCategoriaCaja : buscarInscripcionCategoria,
            obtenerIdCaja :  obtenerIdCaja, 
            cuentasSesion : cuentasSesion,
        },

        paginacion : { 
            pagina : 1,
            limite : 10,
            contadorPagina : 0
        },


        inicialFiltroAlumno : {
            busqueda: "",
            email    : "",
            apellido : ""
        }, 
        
        inicialFiltroPlan : {
            descripcion      : ""
        }, 

    };

return useInscipcion(config)

};