import { PAGINA } from "./variables.globales";
import { apiFetch ,type ApiResponse  } from "../utils/apiFetch";
import type * as TipadoCaja from "../tipadosTs/caja.typado";

export const registrarMovimientoCaja = async ( data : TipadoCaja.DataDetalleCaja) 
: Promise<ApiResponse<TipadoCaja.ResultDetalleCaja>> => {

 
    const ruta  = `${PAGINA}api/detalle_caja`;     
    return await apiFetch( ruta ,{
        method : "POST",
        body  : {
            id_caja : data.id_caja,
  
            id_categoria : data.id_categoria,
            id_cuenta : data.id_cuenta,
        
            monto : data.monto,
            descripcion : data.descripcion,
            referencia_id : data.referencia_id
        }
    } ); 
};


export const obtenerIdCaja = async ( )
: Promise<ApiResponse<{ id_caja : number}>> =>{   
    const ruta = `${PAGINA}api/id_caja`;
    return await apiFetch( ruta , {
        method : "GET"
    });
};

export const metricasPanelCaja = async ( data : TipadoCaja.MetricasCaja)
: Promise<ApiResponse<TipadoCaja.MetricaPanelPrincipal>> => { 
    const {id_caja } = data ;
  
    const ruta = `${PAGINA}api/metricas_caja/${id_caja}`;   
    return await apiFetch(ruta, {
        method : "GET"
    });
    
};

export const abrirCaja = async (data : TipadoCaja.AperturaCajaInputs ,)
: Promise<ApiResponse<TipadoCaja.AperturaCajaRespuesta>> => {

    const {  estado  , detalle } = data ;
    const ruta = `${PAGINA}api/caja_apertura`;  
    return await apiFetch( ruta,  {
        method : "POST",
        body : {
            estado     : estado,
            detalle : detalle
        }
    });

};

export const cerrarCaja = async ( data : TipadoCaja.CierreCajaData) 
: Promise<ApiResponse<TipadoCaja.CierreCajaRespuesta>>=> {
    const { id_caja , 
            monto_sistema, 
            monto_final_real, diferencia_total,
            observaciones_cierre, arqueo_detalle
        } = data ; 

    const ruta = `${PAGINA}api/cierre_caja`;

    console.log("[CIERRE CAJA] Enviando POST a:", ruta);
    return await apiFetch( ruta , {
        method : "POST",
        body : {
            id_caja : id_caja,
            monto_final_real : monto_final_real,
            monto_sistema : monto_sistema,
            diferencia_total : diferencia_total,
            arqueo_detalle : arqueo_detalle,
            observaciones_cierre : observaciones_cierre
        }
    });  
};

export const listadoCategoriaCaja = async ( data : TipadoCaja.listadoCategoriaCaja) 
: Promise<ApiResponse<TipadoCaja.CategoríaCaja[]>> =>{
  
    const { tipo , estado}  = data; 
    const ruta = `${PAGINA}api/lista_categoria_caja_tipos/${tipo}/${estado}`;
    return apiFetch( ruta , {
        method : "GET"
    });
};


export const movimientoCajaDetalle = async ( data : TipadoCaja.DetalleMovimientoCaja, signal? : AbortSignal )
: Promise<ApiResponse<TipadoCaja.DetalleCajaMovimientoResult[]>> => {
    const parametrosConvertidos = {
        id_caja : data.id_caja.toString(),
        limite  : data.limite.toString(),
        offset  : data.offset.toString()
    };
   const rutaCompleta = `${PAGINA}api/movimientos_caja?${new URLSearchParams(parametrosConvertidos).toString()}`;
 
   return await apiFetch( rutaCompleta, {
        method : "GET",
        signal : signal
   });
};

export const listadoTipoCuentas = async ( data : TipadoCaja.DataTipoCuenta,signal? : AbortSignal )
: Promise<ApiResponse<TipadoCaja.ListadoTipoCuentas[]>> => { 
    const { estado } = data ;

    const ruta = `${PAGINA}api/lista_tipos_cuentas/${estado}`;
    
    return await apiFetch( ruta , {
       method : "GET"  ,
       signal : signal
    });
 
};

export const metricasPanelPrincipal = async (data : TipadoCaja.CierreCajaData) =>{
    const {id_caja  } = data;
    const ruta = `${PAGINA}api/metricas_panel/${id_caja}`;   

    return apiFetch( ruta , {
        method : "GET"
    });
};




export const cuentasSesion = async () => {
    const ruta = `${PAGINA}api/cuentas_sesion`;   

    return apiFetch( ruta , {
        method : "GET"
    });   
};

export const transferenciaCaja = async ( data : { id_cuenta_origen : number ; id_cuenta_destino : number ; monto : number ; descripcion : string })
: Promise<ApiResponse<{ id_transferencia : number }>> => {
    const ruta = `${PAGINA}api/transferencia_caja`;
    return await apiFetch( ruta , {
        method : "POST",
        body : {
            id_cuenta_origen : data.id_cuenta_origen,
            id_cuenta_destino : data.id_cuenta_destino,
            monto : data.monto,
            descripcion : data.descripcion
        }
    });
};

export const registrarRetencion = async ( data : { id_cuenta : number ; monto : number ; descripcion : string })
: Promise<ApiResponse<{ id_retencion : number }>> => {
    const ruta = `${PAGINA}api/retencion_caja`;
    return await apiFetch( ruta , {
        method : "POST",
        body : {
            id_cuenta : data.id_cuenta,
            monto : data.monto,
            descripcion : data.descripcion
        }
    });
};

export const retencionesActivas = async ( data : { id_caja : number })
: Promise<ApiResponse<TipadoCaja.RetencionActiva[]>> => {
    const ruta = `${PAGINA}api/retenciones_activas/${data.id_caja}`;
    return await apiFetch( ruta , {
        method : "GET"
    });
};

export const devolverRetencion = async ( data : { id_movimiento : number ; monto_devuelto : number ; observacion : string })
: Promise<ApiResponse<{ id_movimiento : number }>> => {
    const ruta = `${PAGINA}api/devolver_retencion`;
    return await apiFetch( ruta , {
        method : "POST",
        body : {
            id_movimiento : data.id_movimiento,
            monto_devuelto : data.monto_devuelto,
            observacion : data.observacion
        }
    });
};

export const justificarRetencion = async ( data : { id_movimiento : number ; justificacion : string })
: Promise<ApiResponse<{ id_movimiento : number }>> => {
    const ruta = `${PAGINA}api/justificar_retencion`;
    return await apiFetch( ruta , {
        method : "POST",
        body : {
            id_movimiento : data.id_movimiento,
            justificacion : data.justificacion
        }
    });
};