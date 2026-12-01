import React from "react";
import "./movimientocaja.css";
import {
  Calendar,
  Clock,
  Wallet,
  Landmark,
  ArrowDownLeft,
  ArrowUpRight,
} from "lucide-react";

export interface Movimiento {
  id_movimiento: number;
  monto: number;
  descripcion: string | null;
  referencia_id: number | null;
  nombre_categoria: string;
  tipo_movimiento: "ingreso" | "egreso";
  nombre_cuenta: string;
  tipo_cuenta: "fisico" | "virtual";
  fecha_grupo: string;
  hora_formateada: string;
  observaciones: string;
  nombre_alumno_vinculado: string | null;
  estado_retencion: string | null;
}

interface MovimientoCajaProps {
  movimientos: Movimiento[];
  infoDetalle: (
    id_movimiento: number,
    tipo: "ingreso" | "egreso",
    metodo: "fisico" | "virtual",
    monto: number,
    descripcion: string,
    observaciones: string | null,
    dia: string,
    hora: string,
    metodo_pago: string,
    nombre_alumno_vinculado: string | null,
    estado_retencion: string | null,
  ) => void;
}

/** Muestra los movimientos de caja y abre su detalle por clic o teclado. */
export const MovientoCaja: React.FC<MovimientoCajaProps> = ({
  movimientos,
  infoDetalle,
}) => {
  return (
    <div className="movimiento_detalle_contenedor">
      {/* =========================
          HEADER DESKTOP
      ========================== */}
      <div className="movimiento_header">
        <span>
          <Calendar size={14} />
          Fecha
        </span>
        <span>
          <Clock size={14} />
          Hora
        </span>
        <span>
          <Wallet size={14} />
          Cuenta
        </span>
        <span>Estado</span>
        <span>
          <Landmark size={14} />
          Categoría
        </span>
        <span className="header_monto">Monto</span>
      </div>

      {/* =========================
                LISTADO
      ========================== */}
      <div className="movimiento_lista">
        {movimientos
          .filter((mov) => {
            // Excluir "Saldo Inicial" del historial
            if (mov.nombre_categoria === "Saldo Inicial") return false;
            // Excluir retenciones activas: no aparecen en el detalle hasta que se resuelvan
            if (mov.estado_retencion === "activa") return false;
            // Excluir retenciones que fueron devueltas o justificadas completamente
            // Solo la diferencia no devuelta (nueva fila con estado 'activa') aparece en el detalle
            if (mov.estado_retencion === "devuelta" || mov.estado_retencion === "justificada") return false;
            return true;
          })
          .map((mov) => (
            <div
              key={mov.id_movimiento}
              className={`movimiento_fila ${mov.tipo_movimiento}`}
              role="button"
              tabIndex={0}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  event.currentTarget.click();
                }
              }}
              onClick={() =>
                infoDetalle(
                  mov.id_movimiento,
                  mov.tipo_movimiento,
                  mov.tipo_cuenta,
                  mov.monto,
                  mov.nombre_cuenta,
                  mov.descripcion,
                  mov.fecha_grupo,
                  mov.hora_formateada,
                  mov.nombre_categoria,
                  mov.nombre_alumno_vinculado,
                  mov.estado_retencion,
                )
              }
            >
              {/* Fecha */}
              <div className="campo campo_fecha">
                <span className="campo_label">
                  <Calendar size={12} />
                  Fecha
                </span>
                <span className="valor_texto">{mov.fecha_grupo}</span>
              </div>

              {/* Hora */}
              <div className="campo campo_hora">
                <span className="campo_label">
                  <Clock size={12} />
                  Hora
                </span>
                <span className="valor_texto">{mov.hora_formateada}</span>
              </div>

              {/* Cuenta */}
              <div className="campo campo_cuenta">
                <span className="campo_label">
                  <Wallet size={12} />
                  Cuenta
                </span>
                <span className="valor_texto">{mov.nombre_cuenta}</span>
              </div>

              {/* Estado */}
              <div className="campo campo_estado">
                <span className="campo_label">Estado</span>
                <div className={`badge_estado ${mov.tipo_movimiento}`}>
                  {mov.tipo_movimiento === "ingreso" ? (
                    <>
                      <ArrowDownLeft size={13} />
                      Ingreso
                    </>
                  ) : (
                    <>
                      <ArrowUpRight size={13} />
                      Egreso
                    </>
                  )}
                </div>
              </div>

              {/* Categoría */}
              <div className="campo campo_categoria">
                <span className="campo_label">
                  <Landmark size={12} />
                  Categoría
                </span>
                <span className="valor_texto">{mov.nombre_categoria}</span>
              </div>

              {/* Monto */}
              <div className={`campo campo_monto ${mov.tipo_movimiento}`}>
                <span className="campo_label">Monto</span>
                <span className="monto_valor">
                  {mov.tipo_movimiento === "ingreso" ? "+" : "-"} $
                  {mov.monto.toLocaleString("es-AR", {
                    minimumFractionDigits: 2,
                  })}
                </span>
              </div>
            </div>
          ))}
      </div>
    </div>
  );
};
