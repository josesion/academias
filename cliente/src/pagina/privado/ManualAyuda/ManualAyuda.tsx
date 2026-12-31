import { useManualAyuda } from "../../../hooks/ayuda/useManualAyuda";
import "./ManualAyuda.css";

/**
 * Presenta el recorrido voluntario de puesta en marcha y las guías habilitadas.
 */
export const ManualAyudaPage = () => {
  const { gruposRecorrido, guias, iniciarGuia, iniciarRecorrido } = useManualAyuda();

  return (
    <div className="manual-ayuda-contenedor">
      <header className="manual-ayuda-encabezado">
        <div className="manual-ayuda-encabezado-interior">
          <h1 className="manual-ayuda-titulo">Manual de Ayuda</h1>
          <p className="manual-ayuda-subtitulo">
            Empezá un recorrido o abrí una guía interactiva en pantalla.
          </p>
        </div>
      </header>

      {gruposRecorrido.length > 0 && (
        <section className="manual-ayuda-recorrido" aria-labelledby="manual-ayuda-recorrido-titulo">
          <div className="manual-ayuda-seccion-encabezado">
            <div>
              <h2 id="manual-ayuda-recorrido-titulo">Recorrido de puesta en marcha</h2>
              <p>Opcional y adaptado a los módulos habilitados para tu cuenta.</p>
            </div>
            <button type="button" className="manual-ayuda-boton" onClick={iniciarRecorrido}>
              Empezar recorrido
            </button>
          </div>
          <details className="manual-ayuda-detalle">
            <summary>Ver línea de tiempo y requisitos</summary>
            <div className="manual-ayuda-etapas">
              {gruposRecorrido.map((grupo) => (
                <section key={grupo.etapa} className="manual-ayuda-etapa" aria-label={grupo.etapa}>
                  <h3>{grupo.etapa}</h3>
                  <ol className="manual-ayuda-etapa-pasos">
                    {grupo.pasos.map((paso) => (
                      <li key={paso.id}>
                        <strong>{paso.titulo}</strong>
                        <p>{paso.descripcion}</p>
                      </li>
                    ))}
                  </ol>
                </section>
              ))}
            </div>
          </details>
        </section>
      )}

      <section className="manual-ayuda-categorias" aria-labelledby="manual-ayuda-guias-titulo">
        <h2 id="manual-ayuda-guias-titulo">Guías interactivas</h2>
        <ul className="manual-ayuda-lista">
          {guias.map((guia) => (
            <li key={guia.id} className="manual-ayuda-tarjeta">
              <div className="manual-ayuda-tarjeta-contenido">
                <div className="manual-ayuda-tarjeta-texto">
                  <h3 className="manual-ayuda-tarjeta-titulo">{guia.entidad}</h3>
                  <p className="manual-ayuda-tarjeta-flujo">{guia.flujo}</p>
                  <p className="manual-ayuda-tarjeta-descripcion">{guia.descripcion}</p>
                </div>
                <div className="manual-ayuda-tarjeta-acciones">
                  <button type="button" className="manual-ayuda-boton manual-ayuda-boton--secundario" onClick={() => iniciarGuia(guia.id)}>
                    Ver en pantalla
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};
