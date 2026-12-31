//seccion iconos
import { MdCancel } from "react-icons/md";
import { FaList, FaEdit } from "react-icons/fa";
import { AiFillCheckCircle } from "react-icons/ai";
import { BiAddToQueue } from "react-icons/bi";
import { RiDeleteBin6Line } from "react-icons/ri";
import { SlActionRedo, SlActionUndo } from "react-icons/sl";
import { FiShield } from "react-icons/fi";
import { MdSwapHoriz } from "react-icons/md";
//seccion stylos
import "./boton.css";

/**
 * @typedef {Object} BotonProps
 * @property {string} [texto] - El texto que se mostrará en el botón.
 * @property {"Cancel" | "Check" | "List" | "Add" | "Delete" | "Go" | "Back" | "Edit"} [logo] - El nombre del icono a mostrar. Se utiliza para mapear a un componente de icono.
 * @property {number} [size] - El tamaño del icono en píxeles. Por defecto es 20.
 * @property {"aceptar" | "cancelar" | "agregar" | "eliminar" | "listar" | "flechas" | "editar"} [clase] - La clase CSS para aplicar un estilo específico al botón.
 * @property {true | false } [focus] -indica el focus al renderizar el componente
 * @property {boolean} [focus] - Indica si el botón debe recibir el foco automáticamente al renderizar el componente (`autoFocus`).
 * @property {(event: React.MouseEvent<HTMLButtonElement>) => void} [onClick] - La función de callback que se ejecuta cuando el botón es clickeado.
 * @property {boolean} [cargando] - Muestra el spinner y "Procesando...". Si no se pasa, se comporta como antes: usa `disable`.
 */
interface BotonProps {
  texto?: string;
  logo?:
    | "Cancel"
    | "Check"
    | "List"
    | "Add"
    | "Delete"
    | "Go"
    | "Back"
    | "Edit"
    | "Swap"
    | "Shield"
    | null;
  size?: number | 20;
  clase?:
    | "aceptar"
    | "cancelar"
    | "agregar"
    | "eliminar"
    | "listar"
    | "flechas"
    | "editar"
    | "transferencia"
    | "retencion";
  focus?: true | false;
  disable?: true | false;
  type?: "button" | "submit" | "reset";
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  /**
   * Muestra el spinner y "Procesando...". Si no se pasa, se comporta como
   * antes: usa `disable`.
   */
  cargando?: boolean;
  /** Valor opcional del atributo `data-tour` para el motor de ayuda. */
  dataTour?: string;
}

// Objeto de mapeo de logos
/**
 * @constant
 * @type {Record<BotonProps['logo'], React.FC<any>>}
 * @description Mapea el nombre del logo a su componente de icono correspondiente.
 */
const logoMap = {
  Cancel: MdCancel,
  Check: AiFillCheckCircle,
  List: FaList,
  Add: BiAddToQueue,
  Delete: RiDeleteBin6Line,
  Go: SlActionRedo,
  Back: SlActionUndo,
  Edit: FaEdit,
  Swap: MdSwapHoriz,
  Shield: FiShield,
};

/**
 * `Boton` es un componente de UI reutilizable que renderiza un botón con texto e ícono opcional.
 * Acepta diferentes clases para cambiar su estilo y una función para manejar eventos de clic.
 * @param {BotonProps} parametros - Las propiedades pasadas al componente.
 * @returns {JSX.Element} Un elemento JSX que representa el botón.
 */

import { AiOutlineLoading3Quarters } from "react-icons/ai"; // Un icono de carga que gira

export const Boton = (parametros: BotonProps) => {
  const IconComponent = parametros.logo ? logoMap[parametros.logo] : null;
  const estaDeshabilitado = Boolean(parametros.disable);
  const estaCargando = Boolean(parametros.cargando ?? estaDeshabilitado);

  return (
    <button
      className={`boton_personalizado ${parametros.clase} ${estaDeshabilitado ? "boton_deshabilitado" : ""}`}
      onClick={parametros.onClick}
      autoFocus={parametros.focus}
      disabled={estaDeshabilitado}
      type={parametros.type || "submit"}
      aria-busy={estaCargando}
      aria-disabled={estaDeshabilitado}
      data-tour={parametros.dataTour}
    >
      {/* Si está enviando, mostramos el spinner girando */}
      {estaCargando ? (
        <AiOutlineLoading3Quarters
          className="spinner_girando"
          size={parametros.size || 20}
          aria-hidden="true"
        />
      ) : (
        IconComponent && <IconComponent size={parametros.size || 20} aria-hidden="true" />
      )}

      {/* Cambiamos el texto dinámicamente */}
      <span style={{ marginLeft: "8px" }}>
        {estaCargando ? "Procesando..." : parametros.texto}
      </span>
    </button>
  );
};
