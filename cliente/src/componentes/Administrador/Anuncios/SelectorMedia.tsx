import { LuX, LuImagePlus } from "react-icons/lu";

import {
    AYUDA_MEDIA_SIN_ARCHIVO,
    FORMATOS_MEDIA,
    TOPE_IMAGEN_MB,
    TOPE_VIDEO_MB,
} from "./selectorMedia.funciones";
import "./selectormedia.css";

/* ==========================================================================
   SELECTOR DE MEDIA DEL ANUNCIO

   El server acepta una imagen (JPG/PNG/WEBP hasta 2 MB) o un video
   (MP4/WEBM/MOV hasta 50 MB), y **deduce el tipo del `mimetype`**: por eso
   este componente no le pregunta al usuario si es imagen o video, solo le
   deja elegir el archivo y muestra la vista previa que corresponda.

   En MODIFICACIÓN, si no se elige nada, se muestra la media que ya tiene el
   anuncio y la leyenda aclara que se conserva (el `FormData` viaja sin el
   campo `media` y el server no la toca).
   ========================================================================== */

interface SelectorMediaProps {
    /** Archivo nuevo elegido. `null` = se conserva el actual */
    media: File | null;
    /** URL temporal del archivo nuevo o URL de la media existente. */
    urlPrevia: string | null;
    /** Tipo de media que debe usar la vista previa. */
    esVideoPrevio: boolean;
    /** Indica si el archivo nuevo es un video. */
    mediaEsVideo: boolean;
    /** ¿El formulario está guardando? → el input se deshabilita */
    carga: boolean;
    /** Elige el archivo */
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
    /** Deselecciona el archivo nuevo */
    onQuitar: (event: React.MouseEvent<HTMLButtonElement>) => void;
}

export const SelectorMedia = ({
    media,
    urlPrevia,
    esVideoPrevio,
    mediaEsVideo,
    carga,
    onChange,
    onQuitar,
}: SelectorMediaProps) => {
    return (
        <div className="selector_media">
            {/* El input real está oculto (no con `display:none`, que lo sacaría
                del tabulador y del lector de voz): lo dispara el `<label>` de
                abajo, que es el botón que ve el usuario. */}
            <input
                id="anuncio_media"
                type="file"
                className="selector_media_input"
                name="media"
                accept={FORMATOS_MEDIA}
                disabled={carga}
                onChange={onChange}
            />

            <label htmlFor="anuncio_media" className="selector_media_boton">
                Elegir imagen o video
            </label>

            {/* ---------- Vista previa ---------- */}
            <figure className="selector_media_panel" aria-live="polite">
                <div className="selector_media_marco">
                    {urlPrevia ? (
                        esVideoPrevio ? (
                            <video
                                src={urlPrevia}
                                className="selector_media_video"
                                controls
                                // Sin audio: es una vista previa de un aviso
                                muted
                                playsInline
                            />
                        ) : (
                            <img
                                src={urlPrevia}
                                alt="Vista previa de la media del anuncio"
                                className="selector_media_img"
                            />
                        )
                    ) : (
                        <span className="selector_media_vacio">
                            <LuImagePlus size={26} />
                        </span>
                    )}
                </div>

                <figcaption className="selector_media_leyenda">
                    {media
                        ? "Media nueva"
                        : urlPrevia
                            ? "Media actual (sin cambios)"
                            : "Sin media"}
                </figcaption>

                <p className="selector_media_ayuda">
                    {media && mediaEsVideo
                        ? `Video · hasta ${TOPE_VIDEO_MB} MB`
                        : media
                            ? `Imagen · hasta ${TOPE_IMAGEN_MB} MB`
                            : AYUDA_MEDIA_SIN_ARCHIVO}
                </p>
            </figure>

            {/* ---------- Quitar el archivo nuevo ---------- */}
            {media && (
                <button
                    type="button"
                    className="selector_media_quitar"
                    aria-label="Quitar la media nueva"
                    onClick={onQuitar}
                >
                    <LuX size={14} />
                    Quitar
                </button>
            )}
        </div>
    );
};