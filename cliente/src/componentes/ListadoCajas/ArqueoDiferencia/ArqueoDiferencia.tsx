import type {
  ArqueoCajaResumen,
} from "../../../servicio/historial.cajas.fetch";
import {
  formatearDiferencia,
  formatearMonto,
  prepararArqueoVista,
  textoDiferencia,
  varianteDiferencia,
} from "./arqueoDiferencia.funciones";

import "./arqueodiferencia.css";

interface ArqueoDiferenciaProps {
  /**
   * Arqueo de la caja (el `dataArqueo` que devuelve el server en el libro
   * diario). Si viene `null` o sin desglose, la sección **no** se muestra.
   */
  data: ArqueoCajaResumen | null;
}

/**
 * Sección "Diferencia por método de pago" del modal "Libro diario".
 *
 * Muestra, por cada cuenta (método de pago) de la caja, cuánto decía el
 * sistema (`sistema`), cuánto contó el cajero (`real`) y la diferencia
 * (`real − sistema`) con signo, color **y** texto ("Sobrante" / "Faltante" /
 * "Exacto").
 *
 * En el pie compara el total del desglose con la diferencia total de la caja
 * (`diferencia_total` del server) y, si no coinciden, avisa con una nota
 * informativa (no es un error: pasa con las cajas cerradas antes de la
 * corrección del guardado del arqueo, spec 042).
 *
 * Si la caja no tiene arqueo (`data` `null` o `detalle` vacío) **no** se
 * renderiza nada: no se muestra un bloque vacío.
 */
export const ArqueoDiferencia = ({ data }: ArqueoDiferenciaProps) => {
  const vista = prepararArqueoVista(data);

  return vista ? (
    <section
      className="arqueo_diferencia"
      aria-labelledby="titulo_arqueo_diferencia"
      data-tour="libro-diario-arqueo"
    >
      <h3 className="arqueo_diferencia_titulo" id="titulo_arqueo_diferencia">
        Diferencia por método de pago
      </h3>

      <div className="arqueo_diferencia_tabla_wrapper">
        <table className="arqueo_diferencia_tabla">
          <thead>
            <tr>
              <th scope="col">Método de pago</th>
              <th scope="col" className="arqueo_diferencia_col_der">
                Sistema
              </th>
              <th scope="col" className="arqueo_diferencia_col_der">
                Conteo real
              </th>
              <th scope="col" className="arqueo_diferencia_col_der">
                Diferencia
              </th>
            </tr>
          </thead>

          <tbody>
            {vista.filas.map((fila) => (
              <tr key={fila.id_cuenta} className="arqueo_diferencia_fila">
                <td
                  className="arqueo_diferencia_cuenta"
                  data-label="Método de pago"
                >
                  {fila.nombre_cuenta}
                </td>

                <td
                  className="arqueo_diferencia_num"
                  data-label="Sistema"
                >
                  ${formatearMonto(fila.sistema)}
                </td>

                <td
                  className="arqueo_diferencia_num"
                  data-label="Conteo real"
                >
                  ${formatearMonto(fila.real)}
                </td>

                <td
                  className="arqueo_diferencia_num"
                  data-label="Diferencia"
                >
                  <span
                    className={`badge_diferencia ${varianteDiferencia(
                      fila.diferencia,
                    )}`}
                  >
                    <span className="arqueo_diferencia_badge_monto">
                      {formatearDiferencia(fila.diferencia)}
                    </span>
                    <span className="arqueo_diferencia_badge_texto">
                      {textoDiferencia(fila.diferencia)}
                    </span>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>

          <tfoot>
            <tr className="arqueo_diferencia_fila_totales">
              <td colSpan={3}>Total del desglose</td>
              <td className="arqueo_diferencia_num">
                {formatearDiferencia(vista.sumaDesglose)}
              </td>
            </tr>

            <tr className="arqueo_diferencia_fila_total_caja">
              <td colSpan={3}>Diferencia total de la caja</td>
              <td className="arqueo_diferencia_num">
                {formatearDiferencia(vista.diferenciaTotal)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {vista.hayDesajuste && (
        <p className="arqueo_diferencia_nota" aria-live="polite">
          El desglose guardado no coincide con la diferencia total de la caja
          (total del desglose: {formatearDiferencia(vista.sumaDesglose)}; diferencia
          total de la caja: {formatearDiferencia(vista.diferenciaTotal)}). Suele
          ocurrir con las cajas cerradas antes de la corrección del guardado
          del arqueo.
        </p>
      )}
    </section>
  ) : null;
};
