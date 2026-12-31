import React from "react";

import {
  ElementoLista,
  type InscripcionListado,
} from "../ElementoListadoInscrip/ElementoListado";

import { ComponenteCargando } from "../../generales/Cargando/Cargando";
import { ErrorListadoInscripciones } from "../../generales/ErrorListadoInscripciones";
import { SinResultado } from "../../generales/SinItemsListado/SinResultado";
import { prepararDatosListadoInscripciones } from "./contendorListadoInscrip.funciones";

import "./contenedorlsitado.css";

interface Props {
  data: InscripcionListado[];
  carga: boolean;
  error?: string | null;
  onSeleccionarInscripcion: (
    id: number,
    metodo_pago: string,
    monto_pagado: string,
    nombre_completo: string,
    clases_totales: number,
    clases_tomadas: number,
    dni_alumno: number,
    vigencia: string,
    estado: string,
  ) => void;
  abrirInscribir?: () => void;
}

export const ContenedorListadoInscripciones: React.FC<Props> = ({
  data,
  carga,
  error,
  onSeleccionarInscripcion,
  abrirInscribir,
}) => {
  const { filas, sinResultados, accionVacia } = prepararDatosListadoInscripciones(
    data,
    abrirInscribir,
  );

  return (
    <div className="listado_wrapper" data-tour="inscripciones-listado">
      {carga ? (
        <ComponenteCargando local />
      ) : error ? (
        <ErrorListadoInscripciones mensaje={error} />
      ) : sinResultados ? (
        <div className="listado_estado_vacio">
          <SinResultado
            mensaje="No hay inscripciones con los filtros actuales"
            accion={accionVacia}
          />
        </div>
      ) : (
        <>
          <table className="tabla_inscripciones">
            <caption className="sr-only">Listado de inscripciones</caption>
            <thead className="tabla_header">
              <tr>
                <th scope="col">Alumno</th>
                <th scope="col">Plan y Pago</th>
                <th scope="col">Estado de Consumo</th>
                <th scope="col" className="text-right">Inicio</th>
                <th scope="col" className="text-right">Vigencia</th>
                <th scope="col" className="text-center">Estado</th>
              </tr>
            </thead>
            <tbody className="tabla_body">
              {filas.map(({ inscripcion, vigenciaCalculada }) => (
                <ElementoLista
                  key={inscripcion.id_inscripcion}
                  inscripcion={inscripcion}
                  mostrarDesktop={true}
                  mostrarMobile={false}
                  onSeleccionar={(id, metodo_pago, monto_pagado, nombre_completo, clases_totales, clases_tomadas, dni_alumno, vigencia, estado) => {
                    onSeleccionarInscripcion(id, metodo_pago, monto_pagado, nombre_completo, clases_totales, clases_tomadas, dni_alumno, vigencia, estado);
                  }}
                  vigencia={vigenciaCalculada}
                />
              ))}
            </tbody>
          </table>

          <div className="listado_mobile">
            {filas.map(({ inscripcion, vigenciaCalculada }) => (
              <ElementoLista
                key={inscripcion.id_inscripcion}
                inscripcion={inscripcion}
                mostrarDesktop={false}
                mostrarMobile={true}
                onSeleccionar={(id, metodo_pago, monto_pagado, nombre_completo, clases_totales, clases_tomadas, dni_alumno, vigencia, estado) => {
                  onSeleccionarInscripcion(id, metodo_pago, monto_pagado, nombre_completo, clases_totales, clases_tomadas, dni_alumno, vigencia, estado);
                }}
                vigencia={vigenciaCalculada}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
};