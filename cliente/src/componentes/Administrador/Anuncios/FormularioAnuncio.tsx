import { Boton } from "../../generales/Boton/Boton";
import { Inputs } from "../../generales/Inputs/Inputs";
import { CompoError } from "../../generales/Error/Error";
import { SelectorOpt } from "../../generales/CompSelecObt/SelectorOpt";
import { SelectorMedia } from "./SelectorMedia";
import { OPCIONES_CONTACTO } from "./formularioAnuncio.funciones";
import type { OpcionContacto } from "./formularioAnuncio.funciones";

import type { AnunciosTipado } from "../../../reducers/anuncios.reducer";
import type { FilaEmpresa } from "../../../servicio/empresas.fetch";
import "./formularioanuncio.css";

/* ==========================================================================
   FORMULARIO DE ANUNCIOS — ALTA (POST /api/anuncio_alta) y MODIFICACIÓN
   (PUT /api/anuncio_mod)

   Presentacional: recibe todo por props, no toca el estado. El modo lo dice
   `metodo`.

   Lo particular del anuncio: la **media es obligatoria en el alta** (el server
   responde 400 `MEDIA_AUSENTE`) y **opcional en la modificación** (si no se
   elige una, el `FormData` viaja sin el campo y el server conserva la actual).
   ========================================================================== */

interface PropsFormularioAnuncio {
    /** Celdas del form en el reducer (`AnunciosTipado["formulario"]`) */
    formulario: AnunciosTipado["formulario"];
    /** Media nueva elegida. `null` = se conserva la actual (o es el alta) */
    media: File | null;
    /** URL temporal del archivo nuevo o URL de la media existente. */
    urlPreviaMedia: string | null;
    /** Tipo de media que debe usar la vista previa. */
    esVideoPrevio: boolean;
    /** Indica si el archivo nuevo es un video. */
    mediaEsVideo: boolean;
    /** Empresas del selector (ya cargadas en el reducer) */
    empresas: FilaEmpresa[];
    /** Estado de carga de las empresas remotas del selector. */
    cargaOpciones: boolean;
    /** Error de carga de las empresas, separado del guardado del anuncio. */
    errorOpciones: string | null;
    /** Aviso del alta o de la modificación. Null = sin error */
    error: string | null;
    /** ¿Enviando? → el botón Guardar y el input de archivo quedan deshabilitados */
    carga: boolean;
    /** Modo del modal: `"POST"` = alta, `"PUT"` = modificación */
    metodo: AnunciosTipado["metodo"];
    /* Unión de tipos: la pide SelectorOpt, el textarea y Inputs la aceptan */
    cachearFormulario: (
        event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
    ) => void;
    cambiarMedia: (event: React.ChangeEvent<HTMLInputElement>) => void;
    quitarMedia: (event: React.MouseEvent<HTMLButtonElement>) => void;
    /** Guarda el alta (modo POST) */
    postAnuncio: (event: React.MouseEvent<HTMLButtonElement>) => Promise<void>;
    /** Guarda la modificación (modo PUT) */
    putAnuncio: (event: React.MouseEvent<HTMLButtonElement>) => Promise<void>;
    onCerrar: () => void;
}

export const FormularioAnuncio = (props: PropsFormularioAnuncio) => {
    const {
        formulario,
        media,
        urlPreviaMedia,
        esVideoPrevio,
        mediaEsVideo,
        empresas,
        cargaOpciones,
        errorOpciones,
        error,
        carga,
        metodo,
        cachearFormulario,
        cambiarMedia,
        quitarMedia,
        postAnuncio,
        putAnuncio,
        onCerrar,
    } = props;

    return (
        <form
            className="form-anuncio"
            onSubmit={(event) => event.preventDefault()}
        >
            <header className="form-anuncio__encabezado">
                <h2 className="form-anuncio__titulo" id="form_anuncio_titulo">
                    {metodo === "PUT" ? "Modificar anuncio" : "Nuevo anuncio"}
                </h2>

                <p className="form-anuncio__subtitulo">
                    {metodo === "PUT"
                        ? "Actualizá los datos. Si no elegís una media nueva, se conserva la actual."
                        : "Cargá el aviso de una empresa con su imagen o video."}
                </p>
            </header>

            <div className="form-anuncio__grupo form-anuncio__grupo--datos">
                {/* ---------- Empresa ---------- */}
                <div className="form-anuncio__campo">
                    <span className="form-anuncio__label">Empresa</span>

                    <SelectorOpt<FilaEmpresa>
                        categorias={empresas}
                        itemKey="id_empresa"
                        itemLabel="razon_social"
                        name={formulario.id_empresa.name}
                        value={formulario.id_empresa.value}
                        labelDefault={
                            cargaOpciones
                                ? "Cargando empresas..."
                                : errorOpciones
                                  ? "Empresas no disponibles"
                                  : empresas.length === 0
                                    ? "No hay empresas activas"
                                    : "Seleccione una empresa..."
                        }
                        disabled={cargaOpciones || Boolean(errorOpciones) || empresas.length === 0}
                        error={cargaOpciones ? null : errorOpciones}
                        onChangeSelector={cachearFormulario}
                    />
                </div>

                {/* ---------- Tipo de contacto ---------- */}
                <div className="form-anuncio__campo">
                    <span className="form-anuncio__label">Tipo de contacto</span>

                    <SelectorOpt<OpcionContacto>
                        categorias={OPCIONES_CONTACTO}
                        itemKey="valor"
                        itemLabel="etiqueta"
                        name={formulario.tipo_contacto.name}
                        value={formulario.tipo_contacto.value}
                        labelDefault="Seleccione un contacto..."
                        onChangeSelector={cachearFormulario}
                    />
                </div>

                <Inputs
                    type="text"
                    label="Título"
                    placeholder="Titular del anuncio"
                    readonly={false}
                    name={formulario.titulo.name}
                    value={formulario.titulo.value}
                    onChange={cachearFormulario}
                />

                {/* ---------- Descripción: `Inputs` no tiene textarea ---------- */}
                <div className="form-anuncio__campo form-anuncio__campo--ancho">
                    <label htmlFor="anuncio_descripcion" className="form-anuncio__label">
                        Descripción
                    </label>

                    <textarea
                        id="anuncio_descripcion"
                        className="form-anuncio__textarea"
                        name={formulario.descripcion.name}
                        value={formulario.descripcion.value}
                        placeholder="Contá de qué se trata el aviso…"
                        rows={4}
                        maxLength={1000}
                        disabled={carga}
                        onChange={cachearFormulario}
                    />
                </div>
            </div>

            {/* ---------- Media ---------- */}
            <div className="form-anuncio__grupo form-anuncio__grupo--media">
                <span className="form-anuncio__label">
                    Media {metodo === "PUT" ? "(opcional)" : "(obligatoria)"}
                </span>

                <SelectorMedia
                    media={media}
                    urlPrevia={urlPreviaMedia}
                    esVideoPrevio={esVideoPrevio}
                    mediaEsVideo={mediaEsVideo}
                    carga={carga}
                    onChange={cambiarMedia}
                    onQuitar={quitarMedia}
                />
            </div>

            <div className="form-anuncio__acciones">
                {/* El botón elige la función según el método */}
                <Boton
                    disable={carga}
                    clase="agregar"
                    logo={metodo === "PUT" ? "Edit" : "Add"}
                    type="button"
                    texto={metodo === "PUT" ? "Guardar cambios" : "Guardar"}
                    onClick={metodo === "PUT" ? putAnuncio : postAnuncio}
                />

                <Boton
                    clase="cancelar"
                    logo="Cancel"
                    type="button"
                    texto="Cancelar"
                    onClick={onCerrar}
                />
            </div>

            {error && <CompoError mensaje={error} />}
        </form>
    );
};