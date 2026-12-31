import { BookOpen, ArrowDownLeft, ArrowUpRight } from "lucide-react";

import "./librodiario.css";

import type { MovimientoLibroDiario } from "../../../tipadosTs/caja.typado";
import {
  calcularTotales,
  codigoAsiento,
  formatearMoneda,
} from "./libroDiario.funciones";

interface LibroDiarioProps {
  movimientos: MovimientoLibroDiario[];
}

/** Presenta los movimientos cronológicos y los totales del libro diario. */
export const LibroDiarioGeneral = ({ movimientos }: LibroDiarioProps) => {
  const totales = calcularTotales(movimientos);

  return !movimientos || movimientos.length === 0 ? (
    <div className="libro_diario_vacio">
      <BookOpen size={28} />
      <p>Todavía no hay movimientos registrados.</p>
    </div>
  ) : (
    <section
      className="libro_diario_contenedor"
      data-tour="libro-diario-asientos"
    >
      {/* =====================================================
          TABLA
          ===================================================== */}
      <div className="libro_diario_tabla_wrapper">
        <table className="libro_diario_tabla_clasica">
          <thead>
            <tr>
              <th className="col_cod">Cód.</th>
              <th className="col_fecha">Fecha</th>
              <th className="col_cuenta">Concepto</th>
              <th className="col_debe text-right">Debe</th>
              <th className="col_haber text-right">Haber</th>
            </tr>
          </thead>

          <tbody>
            {movimientos.map((mov) => (
              <tr key={mov.id_movimiento} className="fila_asiento">
                <td className="col_cod" data-label="Cód.">
                  {codigoAsiento(mov.id_movimiento)}
                </td>

                <td className="col_fecha" data-label="Fecha">
                  {mov.fecha}
                  <span className="fecha_hora"> {mov.hora}</span>
                </td>

                <td className="col_cuenta" data-label="Concepto">
                  <div className="cuenta_contenido">
                    <span
                      className={`cuenta_icono ${
                        mov.tipo === "ingreso"
                          ? "icono_ingreso"
                          : "icono_egreso"
                      }`}
                    >
                      {mov.tipo === "ingreso" ? (
                        <ArrowDownLeft size={13} />
                      ) : (
                        <ArrowUpRight size={13} />
                      )}
                    </span>

                    <div className="cuenta_texto">
                      <span className="cuenta_categoria">{mov.categoria}</span>
                      <span className="cuenta_meta">
                        {mov.cuenta}
                        {" · "}
                        Caja #{mov.id_caja}
                        {" · "}
                        {mov.usuario}
                      </span>
                      {mov.descripcion && (
                        <span className="cuenta_descripcion">
                          {mov.descripcion}
                        </span>
                      )}
                    </div>
                  </div>
                </td>

                <td className="col_debe text-right" data-label="Debe">
                  {mov.tipo === "ingreso" ? formatearMoneda(mov.monto) : ""}
                </td>

                <td className="col_haber text-right" data-label="Haber">
                  {mov.tipo === "egreso" ? formatearMoneda(mov.monto) : ""}
                </td>
              </tr>
            ))}
          </tbody>

          <tfoot data-tour="libro-diario-totales">
            <tr className="fila_totales">
              <td colSpan={3}>Totales</td>
              <td className="text-right">${formatearMoneda(totales.debe)}</td>
              <td className="text-right">${formatearMoneda(totales.haber)}</td>
            </tr>

            <tr className="fila_total_general">
              <td colSpan={4}>Total general</td>
              <td className="text-right">${formatearMoneda(totales.total)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
};
