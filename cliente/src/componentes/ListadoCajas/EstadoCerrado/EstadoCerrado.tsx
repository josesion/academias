import { LockKeyhole, WalletCards } from "lucide-react";

import "./estadocerrado.css";

/** Muestra el estado y la información disponible cuando no hay una caja abierta. */
export const EstadoCajaCerrada = () => {
  return (
    <section className="estado_caja_cerrada">
      {/* =====================================================
                          ICONO
      ===================================================== */}

      <div className="caja_cerrada_visual">
        <div className="caja_cerrada_icono">
          <WalletCards size={26} />
          <div className="caja_cerrada_candado">
            <LockKeyhole size={13} />
          </div>
        </div>
      </div>

      {/* =====================================================
                         INFORMACIÓN
      ===================================================== */}

      <div className="caja_cerrada_contenido">
        <div className="caja_cerrada_encabezado">
          <h2>No hay una caja abierta</h2>
          <span className="caja_cerrada_badge">
            <span aria-hidden="true"></span>
            Cerrada
          </span>
        </div>

        <p>
          La caja se encuentra cerrada actualmente. Los movimientos permanecerán
          disponibles en el historial.
        </p>
      </div>

    </section>
  );
};
