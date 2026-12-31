import { useChatGestion } from "../../../hooks/chat/useChatGestion";
import { LuFolderPlus, LuHash, LuMegaphone, LuMessageCircle, LuPencil, LuPlus, LuTrash2, LuX } from "react-icons/lu";
import { EliminarVentana } from "../../../componentes/generales/EliminarModal/EliminarModal";
import { useModalAccesible } from "../../../hooks/useModalAccesible";
import { useAyudaAdaptador } from "../../../hooks/ayuda/useAyudaInteractiva";
import { ChatAlumno } from "./ChatAlumno";
import "./chat.css";

export const ChatGestion = () => {
  const {
    salas,
    categorias,
    cargando,
    guardando,
    error,
    aviso,
    formularioAbierto,
    salaEditada,
    salaConversacion,
    salaAEliminar,
    nombre,
    descripcion,
    idCategoria,
    orden,
    soloLectura,
    formularioCategoriaAbierto,
    categoriaEditada,
    nombreCategoria,
    ordenCategoria,
    setSalaConversacion,
    setNombre,
    setDescripcion,
    setIdCategoria,
    setOrden,
    setSoloLectura,
    setNombreCategoria,
    setOrdenCategoria,
    abrirFormulario,
    cerrarFormulario,
    guardarSala,
    cerrarSala,
    solicitarEliminarSala,
    cancelarEliminarSala,
    eliminarSala,
    abrirFormularioCategoria,
    cerrarFormularioCategoria,
    guardarCategoria,
    desactivarCategoria,
  } = useChatGestion();
  useAyudaAdaptador("chat-gestion", setSalaConversacion, null);
  useAyudaAdaptador("chat-gestion-alta", abrirFormulario, undefined);
  useAyudaAdaptador("chat-categoria-alta", abrirFormularioCategoria, undefined);
  const { refDialog } = useModalAccesible({
    abierto: Boolean(salaAEliminar),
    onCerrar: cancelarEliminarSala,
    cerrable: !guardando,
  });

  if (salaConversacion) {
    return (
      <ChatAlumno
        key={salaConversacion.id_chat_sala}
        salaTitular={salaConversacion}
        salasTitular={salas}
        categoriasTitular={categorias}
        onVolverGestion={() => setSalaConversacion(null)}
        onSeleccionarSalaTitular={setSalaConversacion}
      />
    );
  }

  return (
    <section className="chat-page" aria-labelledby="chat-gestion-titulo">
      <header className="chat-page__encabezado">
        <div>
          <h1 id="chat-gestion-titulo">Salas de chat</h1>
          <p>
            Creá espacios de conversación para los alumnos con inscripción
            vigente en tu academia o gimnasio.
          </p>
        </div>
        <button
          className="chat-boton chat-boton--principal"
          type="button"
          onClick={() => abrirFormulario()}
          data-tour="chat-gestion-salas"
        >
          <LuPlus aria-hidden="true" size={18} />
          Crear sala
        </button>
      </header>

      {aviso && (
        <p className="chat-aviso" role="status">
          {aviso}
        </p>
      )}
      {error && (
        <p className="chat-error" role="alert">
          {error}
        </p>
      )}

      <section className="chat-gestion-categorias" aria-labelledby="chat-categorias-titulo" data-tour="chat-gestion-categorias">
        <div className="chat-seccion__encabezado">
          <div>
            <h2 id="chat-categorias-titulo">Categorías</h2>
            <p>Ordená los canales por tema; podés desactivar las categorías vacías.</p>
          </div>
          <button className="chat-boton chat-boton--secundario" onClick={() => abrirFormularioCategoria()} type="button">
            <LuFolderPlus aria-hidden="true" size={17} />
            Crear categoría
          </button>
        </div>
        {formularioCategoriaAbierto && (
          <form className="chat-gestion-categorias__formulario" onSubmit={guardarCategoria}>
            <label className="chat-campo">
              <span>Nombre de categoría</span>
              <input
                autoFocus
                maxLength={100}
                value={nombreCategoria}
                onChange={(evento) => setNombreCategoria(evento.target.value)}
                required
                data-tour="chat-categoria-nombre"
              />
            </label>
            <label className="chat-campo">
              <span>Orden</span>
              <input
                type="number"
                value={ordenCategoria}
                onChange={(evento) => setOrdenCategoria(evento.target.value)}
                data-tour="chat-categoria-orden"
              />
            </label>
            <div className="chat-formulario__acciones">
              <button className="chat-boton chat-boton--secundario" onClick={cerrarFormularioCategoria} type="button" disabled={guardando}>
                Cancelar
              </button>
              <button className="chat-boton chat-boton--principal" type="submit" disabled={guardando || !nombreCategoria.trim()} data-tour="chat-categoria-guardar">
                {guardando ? "Guardando…" : categoriaEditada ? "Guardar categoría" : "Crear categoría"}
              </button>
            </div>
          </form>
        )}
        {categorias.length === 0 ? (
          <p className="chat-gestion-categorias__vacio">Todavía no hay categorías. Los canales actuales aparecerán en “Otros canales”.</p>
        ) : (
          <ul className="chat-gestion-categorias__lista">
            {categorias.map((categoria) => (
              <li key={categoria.id}>
                <span className="chat-gestion-categorias__nombre">
                  <strong>{categoria.nombre}</strong>
                  <span>{categoria.activo === 1 ? `Orden ${categoria.orden}` : "Desactivada"}</span>
                </span>
                <div>
                  <button
                    aria-label={`Editar ${categoria.nombre}`}
                    className="chat-icono-boton"
                    onClick={() => abrirFormularioCategoria(categoria)}
                    type="button"
                  >
                    <LuPencil aria-hidden="true" size={16} />
                  </button>
                  {categoria.activo === 1 && (
                    <button
                      aria-label={`Desactivar ${categoria.nombre}`}
                      className="chat-icono-boton chat-icono-boton--peligro"
                      onClick={() => void desactivarCategoria(categoria)}
                      type="button"
                    >
                      <LuTrash2 aria-hidden="true" size={16} />
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {formularioAbierto && (
        <section
          className="chat-formulario"
          aria-labelledby="chat-formulario-titulo"
        >
          <div className="chat-formulario__encabezado">
            <h2 id="chat-formulario-titulo">
              {salaEditada ? "Editar sala" : "Crear una sala"}
            </h2>
            <button
              className="chat-icono-boton"
              type="button"
              onClick={cerrarFormulario}
              aria-label="Cerrar formulario"
              disabled={guardando}
            >
              <LuX aria-hidden="true" size={18} />
            </button>
          </div>
          <form onSubmit={guardarSala}>
            <label className="chat-campo">
              <span>Nombre de la sala</span>
              <input
                autoFocus
                autoComplete="off"
                maxLength={100}
                value={nombre}
                onChange={(evento) => setNombre(evento.target.value)}
                required
                data-tour="chat-sala-nombre"
              />
            </label>
            <label className="chat-campo">
              <span>Categoría</span>
              <select
                value={idCategoria}
                onChange={(evento) => setIdCategoria(evento.target.value)}
                data-tour="chat-sala-categoria"
              >
                <option value="">Sin categoría</option>
                {categorias.filter((categoria) => categoria.activo === 1).map((categoria) => (
                  <option key={categoria.id} value={categoria.id}>{categoria.nombre}</option>
                ))}
              </select>
            </label>
            <div className="chat-gestion-canal__opciones">
              <label className="chat-campo">
                <span>Orden del canal</span>
                <input
                  type="number"
                  value={orden}
                  onChange={(evento) => setOrden(evento.target.value)}
                  data-tour="chat-sala-orden"
                />
              </label>
              <label className="chat-gestion-canal__solo-lectura">
                <input
                  checked={soloLectura}
                  onChange={(evento) => setSoloLectura(evento.target.checked)}
                  type="checkbox"
                  data-tour="chat-sala-solo_lectura"
                />
                <span>Canal de anuncios (solo lectura para alumnos)</span>
              </label>
            </div>
            <label className="chat-campo">
              <span>
                Descripción{" "}
                <span className="chat-texto-secundario">(opcional)</span>
              </span>
              <textarea
                maxLength={500}
                rows={3}
                value={descripcion}
                onChange={(evento) => setDescripcion(evento.target.value)}
                data-tour="chat-sala-descripcion"
              />
            </label>
            <div className="chat-formulario__acciones">
              <button
                className="chat-boton chat-boton--secundario"
                type="button"
                onClick={cerrarFormulario}
                disabled={guardando}
              >
                Cancelar
              </button>
              <button
                className="chat-boton chat-boton--principal"
                type="submit"
                disabled={guardando || !nombre.trim()}
                data-tour="chat-sala-guardar"
              >
                {guardando
                  ? "Guardando…"
                  : salaEditada
                    ? "Guardar cambios"
                    : "Crear sala"}
              </button>
            </div>
          </form>
        </section>
      )}

      <section
        className="chat-gestion-listado"
        aria-labelledby="chat-listado-titulo"
      >
        <div className="chat-seccion__encabezado">
          <div>
            <h2 id="chat-listado-titulo">Tus salas</h2>
            <p>
              Las salas cerradas conservan su historial. Abrí una sala para
              revisar sus mensajes y participantes conectados.
            </p>
          </div>
          <span className="chat-conteo">
            {salas.length} {salas.length === 1 ? "sala" : "salas"}
          </span>
        </div>

        {cargando ? (
          <p className="chat-estado" role="status">
            Cargando salas…
          </p>
        ) : salas.length === 0 ? (
          <div className="chat-vacio">
            <LuMessageCircle aria-hidden="true" size={25} />
            <h3>Aún no hay salas</h3>
            <p>
              Creá la primera para iniciar una conversación con los alumnos de
              tu academia o gimnasio.
            </p>
            <button
              className="chat-boton chat-boton--secundario"
              type="button"
              onClick={() => abrirFormulario()}
            >
              <LuPlus aria-hidden="true" size={17} />
              Crear primera sala
            </button>
          </div>
        ) : (
          <ul className="chat-salas-gestion">
            {salas.map((sala) => (
              <li className="chat-sala-gestion" key={sala.id_chat_sala}>
                <div className="chat-sala-gestion__info">
                  <div className="chat-sala-gestion__titulo">
                    <h3>{sala.nombre}</h3>
                    <span
                      className={`chat-estado-pill ${sala.estado === "activos" ? "chat-estado-pill--activa" : "chat-estado-pill--cerrada"}`}
                    >
                      {sala.estado === "activos" ? "Abierta" : "Cerrada"}
                    </span>
                  </div>
                  <p>{sala.descripcion || "Sin descripción"}</p>
                  <div className="chat-sala-gestion__metadatos">
                    <span>{sala.categoria_nombre || "Sin categoría"}</span>
                    <span>{sala.solo_lectura === 1 ? <><LuMegaphone aria-hidden="true" size={14} /> Anuncios</> : <><LuHash aria-hidden="true" size={14} /> Chat libre</>}</span>
                    <span>Orden {sala.orden}</span>
                  </div>
                </div>
                <div className="chat-sala-gestion__acciones">
                  {sala.estado === "activos" && (
                    <button
                      className="chat-boton chat-boton--principal"
                      type="button"
                      onClick={() => setSalaConversacion(sala)}
                      disabled={guardando}
                    >
                      <LuMessageCircle aria-hidden="true" size={16} />
                      Ver conversación
                    </button>
                  )}
                  <button
                    className="chat-boton chat-boton--secundario"
                    type="button"
                    onClick={() => abrirFormulario(sala)}
                    disabled={guardando}
                  >
                    <LuPencil aria-hidden="true" size={16} />
                    Editar
                  </button>
                  {sala.estado === "activos" && (
                    <button
                      className="chat-boton chat-boton--peligro"
                      type="button"
                      onClick={() => void cerrarSala(sala)}
                      disabled={guardando}
                    >
                      Cerrar sala
                    </button>
                  )}
                  <button
                    className="chat-boton chat-boton--peligro"
                    type="button"
                    onClick={() => solicitarEliminarSala(sala)}
                    disabled={guardando}
                    aria-label={`Eliminar definitivamente la sala ${sala.nombre}`}
                  >
                    <LuTrash2 aria-hidden="true" size={16} />
                    Eliminar
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {salaAEliminar && (
        <div
          className="chat-gestion-modal-overlay"
          onClick={cancelarEliminarSala}
        >
          <div
            ref={refDialog}
            role="alertdialog"
            aria-modal="true"
            aria-label={`Confirmar eliminación de la sala ${salaAEliminar.nombre}`}
            onClick={(evento) => evento.stopPropagation()}
          >
            <EliminarVentana
              data={salaAEliminar}
              accion={`¿Eliminar definitivamente la sala “${salaAEliminar.nombre}”?`}
              nota="También se borrarán sus mensajes, respuestas y chats privados asociados. Esta acción no se puede deshacer."
              mensaje={error}
              cargando={guardando}
              onSi={(sala) => void eliminarSala(sala)}
              onCancelar={cancelarEliminarSala}
            />
          </div>
        </div>
      )}
    </section>
  );
};
