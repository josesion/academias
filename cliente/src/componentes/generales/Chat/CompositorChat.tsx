import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { LuSend, LuSmile } from "react-icons/lu";

const ALTO_MINIMO_TEXTOAREA = 44;
const ALTO_MAXIMO_TEXTOAREA = 132;

/** Categorías y emojis disponibles en el selector del compositor. */
const CATEGORIAS_EMOJIS = [
  {
    nombre: "Caras y emociones",
    emojis: [
      { simbolo: "🙂", nombre: "sonrisa" }, { simbolo: "😄", nombre: "alegría" },
      { simbolo: "😂", nombre: "risa" }, { simbolo: "🥰", nombre: "cariño" },
      { simbolo: "😉", nombre: "guiño" }, { simbolo: "😎", nombre: "genial" },
      { simbolo: "😢", nombre: "tristeza" }, { simbolo: "😮", nombre: "sorpresa" },
    ],
  },
  {
    nombre: "Gestos",
    emojis: [
      { simbolo: "👍", nombre: "pulgar arriba" }, { simbolo: "👏", nombre: "aplausos" },
      { simbolo: "🙌", nombre: "manos arriba" }, { simbolo: "🙏", nombre: "por favor" },
      { simbolo: "💪", nombre: "fuerza" }, { simbolo: "🤝", nombre: "apretón de manos" },
    ],
  },
  {
    nombre: "Corazones y apoyo",
    emojis: [
      { simbolo: "❤️", nombre: "corazón rojo" }, { simbolo: "💙", nombre: "corazón azul" },
      { simbolo: "💛", nombre: "corazón amarillo" }, { simbolo: "💚", nombre: "corazón verde" },
      { simbolo: "💜", nombre: "corazón violeta" }, { simbolo: "✨", nombre: "brillos" },
    ],
  },
  {
    nombre: "Danza y entrenamiento",
    emojis: [
      { simbolo: "💃", nombre: "bailarina" }, { simbolo: "🕺", nombre: "bailarín" },
      { simbolo: "🩰", nombre: "zapatillas de ballet" }, { simbolo: "🎶", nombre: "notas musicales" },
      { simbolo: "🏆", nombre: "trofeo" }, { simbolo: "🔥", nombre: "fuego" },
      { simbolo: "✅", nombre: "hecho" },
    ],
  },
];

interface SelectorEmojisProps {
  deshabilitado: boolean;
  onInsertar: (emoji: string) => void;
}

/** Presenta emojis agrupados y delega su inserción en el borrador activo. */
const SelectorEmojis = ({ deshabilitado, onInsertar }: SelectorEmojisProps) => {
  const [abierto, setAbierto] = useState(false);
  const id = useId();
  const contenedorRef = useRef<HTMLDivElement>(null);
  const botonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!abierto) return;
    /** Cierra el panel al tocar o hacer clic fuera del selector. */
    const cerrarAlInteractuarFuera = (evento: PointerEvent) => {
      if (!contenedorRef.current?.contains(evento.target as Node)) setAbierto(false);
    };
    /** Cierra el panel con Escape y devuelve el foco al botón disparador. */
    const cerrarConEscape = (evento: globalThis.KeyboardEvent) => {
      if (evento.key !== "Escape") return;
      setAbierto(false);
      botonRef.current?.focus();
    };
    document.addEventListener("pointerdown", cerrarAlInteractuarFuera);
    document.addEventListener("keydown", cerrarConEscape);
    return () => {
      document.removeEventListener("pointerdown", cerrarAlInteractuarFuera);
      document.removeEventListener("keydown", cerrarConEscape);
    };
  }, [abierto]);

  return (
    <div className="chat-selector-emojis" ref={contenedorRef}>
      <button
        aria-label={abierto ? "Cerrar selector de emojis" : "Abrir selector de emojis"}
        aria-controls={id}
        aria-expanded={abierto}
        className="chat-icono-boton chat-selector-emojis__boton"
        disabled={deshabilitado}
        onClick={() => setAbierto((actual) => !actual)}
        ref={botonRef}
        type="button"
      >
        <LuSmile aria-hidden="true" size={19} />
      </button>
      <div
        aria-label="Selector de emojis"
        className="chat-selector-emojis__panel"
        hidden={!abierto}
        id={id}
        role="group"
      >
        {CATEGORIAS_EMOJIS.map((categoria, indice) => (
          <section aria-labelledby={`${id}-categoria-${indice}`} className="chat-selector-emojis__categoria" key={categoria.nombre}>
            <h3 id={`${id}-categoria-${indice}`}>{categoria.nombre}</h3>
            <div className="chat-selector-emojis__opciones">
              {categoria.emojis.map((emoji) => (
                <button
                  aria-label={`Insertar emoji: ${emoji.nombre}`}
                  className="chat-selector-emojis__opcion"
                  key={emoji.nombre}
                  onClick={() => {
                    onInsertar(emoji.simbolo);
                    setAbierto(false);
                  }}
                  title={emoji.nombre}
                  type="button"
                >
                  <span aria-hidden="true">{emoji.simbolo}</span>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
};

/** Inserta un emoji en la posición de selección y conserva el foco del campo. */
const insertarEmojiEnBorrador = (
  emoji: string,
  texto: string,
  actualizarTexto: (texto: string) => void,
  campo: HTMLTextAreaElement | null,
) => {
  const inicio = campo?.selectionStart ?? texto.length;
  const fin = campo?.selectionEnd ?? texto.length;
  const textoActualizado = `${texto.slice(0, inicio)}${emoji}${texto.slice(fin)}`;
  if (campo && campo.maxLength >= 0 && textoActualizado.length > campo.maxLength) return;

  actualizarTexto(textoActualizado);
  if (!campo) return;
  window.requestAnimationFrame(() => {
    campo.focus();
    campo.setSelectionRange(inicio + emoji.length, inicio + emoji.length);
  });
};

/** Props de `CompositorChat`. */
export interface CompositorChatProps {
  valor: string;
  onCambiarValor: (valor: string) => void;
  onEnviar: () => void;
  deshabilitado: boolean;
  enviando: boolean;
  placeholder: string;
  etiquetaCampo: string;
  maxLength?: number;
  textoAyudaAtajos: string;
  textoBotonEnviar?: string;
  /** Valor opcional del atributo `data-tour` del campo de escritura. */
  dataTour?: string;
}

/**
 * Compositor del chat con textarea de auto-alto, envío con Enter, salto con
 * Shift+Enter, contador de caracteres y selector de emojis integrado.
 */
export const CompositorChat = ({
  valor,
  onCambiarValor,
  onEnviar,
  deshabilitado,
  enviando,
  placeholder,
  etiquetaCampo,
  maxLength = 2000,
  textoAyudaAtajos,
  textoBotonEnviar,
  dataTour,
}: CompositorChatProps) => {
  const campoId = useId();
  const ayudaId = useId();
  const contadorId = useId();
  const campoRef = useRef<HTMLTextAreaElement>(null);
  const bloqueado = deshabilitado || enviando;
  const longitud = valor.length;
  const enAdvertencia = maxLength > 0 && maxLength - longitud <= 100;

  /** Ajusta el alto del textarea a su contenido entre 44 y 132 px. */
  const ajustarAltoCampo = useCallback(() => {
    const campo = campoRef.current;
    if (!campo) return;
    campo.style.height = "auto";
    const alturaAjustada = Math.min(campo.scrollHeight, ALTO_MAXIMO_TEXTOAREA);
    campo.style.height = `${Math.max(ALTO_MINIMO_TEXTOAREA, alturaAjustada)}px`;
    campo.style.overflowY = campo.scrollHeight > ALTO_MAXIMO_TEXTOAREA ? "auto" : "hidden";
  }, []);

  useLayoutEffect(() => {
    ajustarAltoCampo();
  }, [valor, ajustarAltoCampo]);

  useEffect(() => {
    /** Recalcula el alto del textarea tras redimensionar o rotar la ventana. */
    const alRedimensionar = () => ajustarAltoCampo();
    window.addEventListener("resize", alRedimensionar);
    window.addEventListener("orientationchange", alRedimensionar);
    return () => {
      window.removeEventListener("resize", alRedimensionar);
      window.removeEventListener("orientationchange", alRedimensionar);
    };
  }, [ajustarAltoCampo]);

  /** Envía con Enter y permite saltos de línea con Shift+Enter. */
  const alPresionarTecla = (evento: KeyboardEvent<HTMLTextAreaElement>) => {
    if (evento.key !== "Enter") return;
    if (evento.shiftKey || evento.ctrlKey || evento.altKey || evento.metaKey) return;
    if (evento.nativeEvent.isComposing) return;
    evento.preventDefault();
    if (bloqueado || !valor.trim()) return;
    onEnviar();
  };

  /** Envía el borrador mediante el botón o el envío nativo del formulario. */
  const alEnviarFormulario = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    if (bloqueado || !valor.trim()) return;
    onEnviar();
  };

  return (
    <form className="chat-compositor" onSubmit={alEnviarFormulario}>
      <SelectorEmojis
        deshabilitado={bloqueado}
        onInsertar={(emoji) => insertarEmojiEnBorrador(emoji, valor, onCambiarValor, campoRef.current)}
      />
      <div className="chat-compositor__campo">
        <label className="visually-hidden" htmlFor={campoId}>{etiquetaCampo}</label>
        <div className="chat-compositor__entrada">
          <textarea
            ref={campoRef}
            id={campoId}
            className="chat-compositor__textarea"
            rows={1}
            maxLength={maxLength}
            value={valor}
            onChange={(evento) => onCambiarValor(evento.target.value)}
            onKeyDown={alPresionarTecla}
            placeholder={placeholder}
            disabled={bloqueado}
            aria-describedby={`${ayudaId}${enAdvertencia ? ` ${contadorId}` : ""}`}
            aria-keyshortcuts="Enter"
            data-tour={dataTour}
          />
        </div>
        <div className="chat-compositor__meta">
          <p className="chat-compositor__ayuda" id={ayudaId}>{textoAyudaAtajos}</p>
          <p
            className={`chat-compositor__contador${enAdvertencia ? " chat-compositor__contador--advertencia" : ""}`}
            id={contadorId}
            aria-live={enAdvertencia ? "polite" : undefined}
            aria-hidden={enAdvertencia ? undefined : true}
          >
            {longitud}/{maxLength}
          </p>
        </div>
      </div>
      <button
        className="chat-boton chat-boton--principal chat-enviar"
        type="submit"
        disabled={bloqueado || !valor.trim()}
        aria-label={textoBotonEnviar ?? "Enviar mensaje"}
      >
        <LuSend aria-hidden="true" size={17} />
        <span>{textoBotonEnviar ?? "Enviar"}</span>
      </button>
    </form>
  );
};
