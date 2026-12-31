import React, { useId } from "react";
import { ChevronDown, Search } from "lucide-react";
import "./selector.css";

interface PropSelector<T> {
  onChange?: (event: React.ChangeEvent<HTMLInputElement>) => void;
  objetoListado: T[];
  titulo: string;
  name: string;
  input_list: string;
  valueKey: string;
  displayKey?: string;
  tipo: "text" | "number";
  value?: string | number;
  /** Texto de ayuda para accesibilidad (se usa en aria-describedby) */
  hint?: string;
  /** Label expandido para lectores de pantalla (aria-label) */
  ariaLabel?: string;
  /** Referencia al input para permitir enfocar el campo desde el formulario. */
  inputRef?: React.Ref<HTMLInputElement>;
  /** Valor opcional del atributo `data-tour` para el motor de ayuda. */
  dataTour?: string;
  /** Mensaje de validación del campo. */
  error?: string | null;
  /**
   * Pinta un spinner en el borde derecho del campo mientras se cargan los
   * datos (spec 038).
   *
   * Es **aditiva**: por defecto el campo se ve exactamente igual que antes.
   * El spinner reemplaza al chevron (no conviven) para no sumar elementos ni
   * hacer saltar el layout del input.
   */
  cargando?: boolean;
}

export const SelectorPlegable = <T,>(parametros: PropSelector<T>) => {
  const hintId = useId();
  const errorId = `${parametros.input_list}-error`;
  const hintText = parametros.hint ?? `Escribe para filtrar por ${parametros.valueKey.toLowerCase()}...`;
  const describedBy = [parametros.hint ? hintId : null, parametros.error ? errorId : null]
    .filter(Boolean)
    .join(" ") || undefined;

  return (
    <div className="caja_contenedor">
      <label
        className="selector_label"
        htmlFor={parametros.input_list + "-input"}
      >
        {parametros.titulo}
      </label>

      <div className="selector_input_wrapper">
        <span className="selector_icono_izq" aria-hidden="true">
          <Search size={16} />
        </span>

        <input
          list={parametros.input_list}
          id={parametros.input_list + "-input"}
          ref={parametros.inputRef}
          name={parametros.name}
          placeholder={hintText}
          onChange={parametros.onChange}
          type={parametros.tipo}
          value={parametros.value}
          data-tour={parametros.dataTour}
          className={`selector_input_cyber${parametros.error ? " selector_input_cyber--error" : ""}`}
          aria-label={parametros.ariaLabel}
          aria-invalid={parametros.error ? true : undefined}
          aria-describedby={describedBy}
          aria-busy={parametros.cargando || undefined}
          autoComplete="off"
        />

        <span className="selector_icono_der" aria-hidden="true">
          {parametros.cargando ? (
            <span className="spinner_mini" />
          ) : (
            <ChevronDown size={16} />
          )}
        </span>
      </div>

      {parametros.hint && (
        <span id={hintId} className="selector_hint">
          {parametros.hint}
        </span>
      )}

      {parametros.error && (
        <p id={errorId} className="selector_error" role="alert">
          {parametros.error}
        </p>
      )}

      <datalist id={parametros.input_list} className="selector_contenedor">
        {parametros.objetoListado.map((item: T, index) => {
          const itemData = item as unknown as Record<string, unknown>;
          let valueToReturn = itemData[parametros.valueKey];
          let displayLabel: string | number = typeof valueToReturn === "string" || typeof valueToReturn === "number"
            ? valueToReturn
            : "";
          const nombre = itemData.Nombre;
          const apellido = itemData.Apellido;

          if (
            parametros.displayKey === "persona" &&
            typeof nombre === "string" &&
            typeof apellido === "string"
          ) {
            const email = typeof itemData.email === "string" ? itemData.email : "";
            const dni = typeof itemData.Dni === "string" || typeof itemData.Dni === "number"
              ? itemData.Dni
              : "";
            valueToReturn = email || dni;
            const nombreCompleto = `${nombre} ${apellido}`;
            const esMenor = itemData.es_menor === true || Number(itemData.es_menor) === 1;
            const tutor = [itemData.tutor_nombre, itemData.tutor_apellido]
              .filter((parte): parte is string => typeof parte === "string" && parte.length > 0)
              .join(" ");
            displayLabel = esMenor
              ? `${nombreCompleto} (menor${tutor ? `, tutor: ${tutor}` : ""})`
              : nombreCompleto;
          }

          const optionValue = typeof valueToReturn === "string" || typeof valueToReturn === "number"
            ? valueToReturn
            : "";
          const optionKey = typeof itemData.id === "string" || typeof itemData.id === "number"
            ? itemData.id
            : index;

          return (
            <option key={optionKey} value={optionValue}>
              {displayLabel}
            </option>
          );
        })}
      </datalist>
    </div>
  );
};
