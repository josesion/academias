import { useEffect, useRef, useState } from "react";

import { coloresSobrios } from "./ListadoCajasBase";

import { type ListadoCajas , type ListadoCajaAction} from "../../reducers/listadoCajaReducer";
import type { CajasResumenResponse, DataResumen } from "../../servicio/historial.cajas.fetch";
import type { ApiSuccessResponse } from "../../utils/apiFetch";

type ServicioCrud = (data: DataResumen, signal?: AbortSignal) => Promise<ApiSuccessResponse<CajasResumenResponse>>;

interface LibroDiarioCongif {

        servicios : {
            detalleCajaResumen : ServicioCrud
        },
        stateLibroDiario : ListadoCajas,
        dispatchLibroDiario :  React.Dispatch<ListadoCajaAction>;
};

export const useLibroDiario = ( config : LibroDiarioCongif) => {

    const { dispatchLibroDiario } = config;

    /** Estado de salida del modal para dejar correr la animación CSS de cierre. */
    const [estaCerrando, setEstaCerrando] = useState(false);
    const timeoutCierreRef = useRef<number | null>(null);

    // Limpia el timeout del cierre animado si el componente se desmonta.
    useEffect(() => {
      return () => {
        if (timeoutCierreRef.current !== null) {
          window.clearTimeout(timeoutCierreRef.current);
        }
      };
    }, []);

    /**
     * Pide el libro diario de la caja y guarda el resultado en el estado.
     *
     * Además de los movimientos (`dataDetalle`) y el gráfico por método de pago
     * (`dataMetodo`), guarda el **arqueo** (`dataArqueo`): el desglose por cuenta
     * con el conteo real del cajero contra lo que decía el sistema (spec 042).
     * Si el server no lo manda (caja inexistente), queda en `null` y la sección
     * no se muestra.
     */
    const abrirLibroDiario =async (idCaja?: number) =>{
      if (idCaja == null) return;

      dispatchLibroDiario({ type : "SET_MODAL_LIBRO_DIARIO" , payload : true });
      dispatchLibroDiario({ type : "SET_ID_CAJA_ACTUAL" , payload : idCaja });
      dispatchLibroDiario({ type : "SET_CARGA_DETALLE", payload : true });

      const detalle = config.servicios.detalleCajaResumen;
      
      try {
        const resultDetalle = await detalle({ id_caja : idCaja });
    
        const metodoPago = resultDetalle.code === 'LISTADO_DETALLE_CAJA_OK' ? resultDetalle.data.dataMetodo : null ;

        const metodoPagoSet = metodoPago?.map( ( item :{id_cuenta : number, metodo : string, total : number} , index : number ) =>({
          ...item,
          color : coloresSobrios[index % coloresSobrios.length]
        })) ?? [];

        const result = resultDetalle.code === 'LISTADO_DETALLE_CAJA_OK' 
                       ? { 
                            dataDetalle: resultDetalle.data.dataDetalle,
                            dataMetodo : metodoPagoSet,
                            dataArqueo : resultDetalle.data.dataArqueo ?? null
                       } : null;
                       
        dispatchLibroDiario({ 
              type : "SET_DETALLE_CAJA", 
              payload : result 
              ? result
              : null  
        }); 
      } finally {
        dispatchLibroDiario({ type : "SET_CARGA_DETALLE", payload : false });
      }

    };

    const cerrarLibroDiario = () =>{
      dispatchLibroDiario({ type : "SET_MODAL_LIBRO_DIARIO" , payload : false });
      // y aca lo borramos
      dispatchLibroDiario({ type : "SET_DETALLE_CAJA", payload : null });
      dispatchLibroDiario({ type : "SET_ID_CAJA_ACTUAL" , payload : null });
      dispatchLibroDiario({ type : "SET_CARGA_DETALLE", payload : false });
    };

    /**
     * Cierra el modal del libro diario esperando la animación de salida (300 ms).
     */
    const manejarCierreConAnimacion = () => {
      setEstaCerrando(true);
      timeoutCierreRef.current = window.setTimeout(() => {
        cerrarLibroDiario();
        setEstaCerrando(false);
        timeoutCierreRef.current = null;
      }, 300);
    };


 return{
    abrirLibroDiario, cerrarLibroDiario,
    estaCerrando, manejarCierreConAnimacion,
 }   
};