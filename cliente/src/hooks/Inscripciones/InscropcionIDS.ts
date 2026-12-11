
import { useEffect } from "react";
//hooks

//Reducer
import type { InscripcionAcciones } from "../../reducers/inscripcionReducer";
import type { DataCajaDetalleIDs } from "../../tipadosTs/caja.typado";


type ServicioCrud = (data: any, signal?: AbortSignal) => Promise<any>;

interface IDsInscripciones {

     servicios :{
        inscripcionCategoriaCaja     : ServicioCrud,
     },
     dispatch :  React.Dispatch<InscripcionAcciones>;
};

export const InscripcionIDS = ( config : IDsInscripciones) => {

    const { dispatch } = config;

  // ──────────────────────────────────────────────────────────────
  // Obtencion del id de Inscripcion predeterminado
  // ──────────────────────────────────────────────────────────────
    

  useEffect( () => {
      const obtenerIdInscipcion = async () => {
          const servicioApiFetch = config.servicios.inscripcionCategoriaCaja;
          const idCategoriaInscripcion = await servicioApiFetch( {} );   
        
          if ( idCategoriaInscripcion.code === "CATEGORIA_INSCRIPCION_OK" && idCategoriaInscripcion.data){
  
              dispatch({
                      type: "SET_MOVIMIENTOS_IDS", 
                      payload: { id_categoria: idCategoriaInscripcion.data.id_categoria } as DataCajaDetalleIDs
              });
          }else{
              dispatch({
                      type: "SET_MOVIMIENTOS_IDS", 
                      payload: { id_categoria: null } as DataCajaDetalleIDs
                  });           
          };
      };
      obtenerIdInscipcion();
  }, [config.servicios.inscripcionCategoriaCaja, dispatch] );

};