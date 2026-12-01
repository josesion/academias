import { Pencil } from "lucide-react";
import "./itemGenerico.css";

type ItemGenericoProps<T extends object> = {
  textoBoton: string;
  data: T;
  onEditarButton?: (data: T) => void;
  onEliminarButton?: (data: T) => void;
};

/** Presenta un registro de gestión con sus datos clave y acciones disponibles.
 * @template T
 * @param {ItemGenericoProps<T>} props - Datos del registro y callbacks existentes.
 */
export function ItemGenerico<T extends object>({
  data,
  onEditarButton,
  onEliminarButton,
  textoBoton,
}: ItemGenericoProps<T>) {
  const entries = data
    ? (Object.entries(data) as [string, unknown][])
    : [];

  // Buscamos si hay un ID o código para mostrarlo arriba de todo
  const idEntry = entries.find(
    ([key]) =>
      key.toLowerCase().includes("id") || key.toLowerCase().includes("codigo"),
  );

  // Resto de los campos (ej: mes, cantidad_clases, monto, nombre, etc.)
  const otherEntries = entries.filter(
    ([key]) =>
      !key.toLowerCase().includes("id") &&
      !key.toLowerCase().includes("codigo") &&
      !["es_menor", "tutor_dni", "tutor_nombre", "tutor_apellido", "tutor_email", "tutor_celular", "relacion_con_alumno"].includes(key.toLowerCase()),
  );

  const esMenorEntry = entries.find(([key]) => key.toLowerCase() === "es_menor");
  const esMenor = esMenorEntry?.[1] === true || Number(esMenorEntry?.[1]) === 1;
  const nombreTutor = [
    entries.find(([key]) => key.toLowerCase() === "tutor_nombre")?.[1],
    entries.find(([key]) => key.toLowerCase() === "tutor_apellido")?.[1],
  ].filter(Boolean).join(" ");
  const relacionTutor = entries.find(([key]) => key.toLowerCase() === "relacion_con_alumno")?.[1];

  // Helpers para identificar claves específicas y darles contexto visual si querés
  const formatLabel = (key: string) => {
    const lower = key.toLowerCase();
    if (lower.includes("clase")) return "Clases";
    if (lower.includes("mes")) return "Mes";
    if (
      lower.includes("monto") ||
      lower.includes("precio") ||
      lower.includes("total")
    )
      return "Monto";
    return key.replace(/_/g, " ");
  };

  // Texto que identifica al item dentro del listado. Se usa en los
  // `aria-label` de los botones: sin esto el lector de voz anuncia solo
  // "EDITAR" / "DAR DE BAJA" sin decir sobre QUE fila (WCAG 2.4.6).
  const identificador = idEntry ? `#${idEntry[1]}` : "";

  return (
    <div className="item_card_editorial">
      <div className="item_card_body">
        {/* Identificador / ID superior (Ej: #0842) */}
        {idEntry && (
          <span className="item_id_editorial">
            #{idEntry[1] === null || idEntry[1] === undefined ? "" : String(idEntry[1])}
          </span>
        )}

        {/* Contenido dinámico con etiquetas claras */}
        <div className="item_contenido_principal">
          {otherEntries.map(([key, value], index) => {
            const displayValue =
              value === null || value === undefined ? "-" : String(value);
            const esPrincipal = index === 0; // El primer campo sigue manteniendo protagonismo visual grande

            return (
              <div
                key={key}
                className={
                  esPrincipal ? "item_bloque_principal" : "item_bloque_detalle"
                }
              >
                <span className="item_label_editorial">{formatLabel(key)}</span>
                <span
                  className={
                    esPrincipal ? "item_valor_titulo" : "item_valor_sub"
                  }
                >
                  {displayValue}
                </span>
              </div>
            );
          })}
          {esMenor && (
            <div className="item_bloque_detalle">
              <span className="item_label_editorial">Tipo de alumno</span>
              <span className="item_valor_sub">Menor</span>
            </div>
          )}
          {esMenor && nombreTutor && (
            <div className="item_bloque_detalle">
              <span className="item_label_editorial">Tutor</span>
              <span className="item_valor_sub">
                {nombreTutor}{relacionTutor ? ` (${relacionTutor})` : ""}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Acciones minimalistas abajo */}
      <div className="item_card_actions">
        <button
          type="button"
          className="item_link_editar"
          onClick={() => onEditarButton && data && onEditarButton(data)}
          aria-label={identificador ? `Editar ${identificador}` : "Editar"}
        >
          <Pencil size={16} aria-hidden="true" /> Editar
        </button>

        {onEliminarButton && (
          <button
            type="button"
            className="item_link_eliminar"
            onClick={() => onEliminarButton && data && onEliminarButton(data)}
            aria-label={
              identificador
                ? `${textoBoton} ${identificador}`
                : textoBoton
            }
          >
            {textoBoton}
          </button>
        )}
      </div>
    </div>
  );
}
