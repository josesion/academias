import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  cerrarSalaChat,
  crearCategoriaChat,
  crearSalaChat,
  desactivarCategoriaChat,
  eliminarSalaChat,
  listarCategoriasGestion,
  modificarSalaChat,
  modificarCategoriaChat,
  type ChatCategoria,
  type ChatCategoriaInput,
  type ChatSala,
  type ChatSalaInput,
} from "../../servicio/chat.fetch";

/** Gestiona el listado, el formulario y las acciones CRUD de las salas de chat. */
export const useChatGestion = () => {
  const [salas, setSalas] = useState<ChatSala[]>([]);
  const [categorias, setCategorias] = useState<ChatCategoria[]>([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [formularioAbierto, setFormularioAbierto] = useState(false);
  const [salaEditada, setSalaEditada] = useState<ChatSala | null>(null);
  const [salaConversacion, setSalaConversacion] = useState<ChatSala | null>(null);
  const [nombre, setNombre] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [idCategoria, setIdCategoria] = useState("");
  const [orden, setOrden] = useState("0");
  const [soloLectura, setSoloLectura] = useState(false);
  const [formularioCategoriaAbierto, setFormularioCategoriaAbierto] = useState(false);
  const [categoriaEditada, setCategoriaEditada] = useState<ChatCategoria | null>(null);
  const [nombreCategoria, setNombreCategoria] = useState("");
  const [ordenCategoria, setOrdenCategoria] = useState("0");
  const [salaAEliminar, setSalaAEliminar] = useState<ChatSala | null>(null);

  const cargarSalas = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const respuesta = await listarCategoriasGestion();
      if (respuesta.error) {
        setError(respuesta.message);
        return;
      }
      setSalas(respuesta.data?.canales ?? []);
      setCategorias(respuesta.data?.categorias ?? []);
    } catch (errorDesconocido) {
      setError(errorDesconocido instanceof Error ? errorDesconocido.message : "No se pudieron cargar las salas.");
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargarSalas();
  }, [cargarSalas]);

  const abrirFormulario = (sala?: ChatSala) => {
    setError(null);
    setAviso(null);
    setSalaEditada(sala ?? null);
    setNombre(sala?.nombre ?? "");
    setDescripcion(sala?.descripcion ?? "");
    setIdCategoria(sala?.id_categoria ? String(sala.id_categoria) : "");
    setOrden(String(sala?.orden ?? 0));
    setSoloLectura(sala?.solo_lectura === 1);
    setFormularioAbierto(true);
  };

  const cerrarFormulario = () => {
    if (guardando) return;
    setFormularioAbierto(false);
    setSalaEditada(null);
    setNombre("");
    setDescripcion("");
    setIdCategoria("");
    setOrden("0");
    setSoloLectura(false);
  };

  const guardarSala = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    const datos: ChatSalaInput = {
      nombre: nombre.trim(),
      descripcion: descripcion.trim() || null,
      id_categoria: idCategoria ? Number(idCategoria) : null,
      orden: Number(orden) || 0,
      solo_lectura: soloLectura,
    };
    if (!datos.nombre) return;

    setGuardando(true);
    setError(null);
    try {
      const respuesta = salaEditada
        ? await modificarSalaChat(salaEditada.id_chat_sala, datos)
        : await crearSalaChat(datos);
      if (respuesta.error) {
        setError(respuesta.message);
        return;
      }
      setAviso(salaEditada ? "La sala se actualizó." : "La sala se creó.");
      setFormularioAbierto(false);
      setSalaEditada(null);
      setNombre("");
      setDescripcion("");
      setIdCategoria("");
      setOrden("0");
      setSoloLectura(false);
      await cargarSalas();
    } catch (errorDesconocido) {
      setError(errorDesconocido instanceof Error ? errorDesconocido.message : "No se pudo guardar la sala.");
    } finally {
      setGuardando(false);
    }
  };

  const abrirFormularioCategoria = (categoria?: ChatCategoria) => {
    setError(null);
    setAviso(null);
    setCategoriaEditada(categoria ?? null);
    setNombreCategoria(categoria?.nombre ?? "");
    setOrdenCategoria(String(categoria?.orden ?? 0));
    setFormularioCategoriaAbierto(true);
  };

  const cerrarFormularioCategoria = () => {
    if (guardando) return;
    setFormularioCategoriaAbierto(false);
    setCategoriaEditada(null);
    setNombreCategoria("");
    setOrdenCategoria("0");
  };

  const guardarCategoria = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    const datos: ChatCategoriaInput = {
      nombre: nombreCategoria.trim(),
      orden: Number(ordenCategoria) || 0,
    };
    if (!datos.nombre) return;
    setGuardando(true);
    setError(null);
    try {
      const respuesta = categoriaEditada
        ? await modificarCategoriaChat(categoriaEditada.id, datos)
        : await crearCategoriaChat(datos);
      if (respuesta.error) {
        setError(respuesta.message);
        return;
      }
      setAviso(categoriaEditada ? "La categoría se actualizó." : "La categoría se creó.");
      setFormularioCategoriaAbierto(false);
      setCategoriaEditada(null);
      setNombreCategoria("");
      setOrdenCategoria("0");
      await cargarSalas();
    } catch (errorDesconocido) {
      setError(errorDesconocido instanceof Error ? errorDesconocido.message : "No se pudo guardar la categoría.");
    } finally {
      setGuardando(false);
    }
  };

  const desactivarCategoria = async (categoria: ChatCategoria) => {
    if (!window.confirm(`¿Desactivar la categoría “${categoria.nombre}”?`)) return;
    setError(null);
    try {
      const respuesta = await desactivarCategoriaChat(categoria.id);
      if (respuesta.error) {
        setError(respuesta.message);
        return;
      }
      setAviso(`Se desactivó “${categoria.nombre}”.`);
      await cargarSalas();
    } catch (errorDesconocido) {
      setError(errorDesconocido instanceof Error ? errorDesconocido.message : "No se pudo desactivar la categoría.");
    }
  };

  const cerrarSala = async (sala: ChatSala) => {
    if (!window.confirm(`¿Cerrar la sala “${sala.nombre}”? Los alumnos ya no podrán ingresar ni leer su historial.`)) return;
    setError(null);
    setAviso(null);
    try {
      const respuesta = await cerrarSalaChat(sala.id_chat_sala);
      if (respuesta.error) {
        setError(respuesta.message);
        return;
      }
      setAviso(`Se cerró “${sala.nombre}”.`);
      await cargarSalas();
    } catch (errorDesconocido) {
      setError(errorDesconocido instanceof Error ? errorDesconocido.message : "No se pudo cerrar la sala.");
    }
  };

  /** Abre la confirmación para eliminar una sala y el historial asociado.
   * @param sala Sala seleccionada para eliminar.
   */
  const solicitarEliminarSala = (sala: ChatSala) => {
    if (guardando) return;
    setError(null);
    setAviso(null);
    setSalaAEliminar(sala);
  };

  /** Cierra la confirmación de eliminación si no hay una operación en curso. */
  const cancelarEliminarSala = () => {
    if (guardando) return;
    setSalaAEliminar(null);
  };

  /** Elimina definitivamente la sala y sus conversaciones asociadas.
   * @param sala Sala confirmada para eliminar.
   */
  const eliminarSala = async (sala: ChatSala) => {
    if (guardando) return;
    setGuardando(true);
    setError(null);
    setAviso(null);
    try {
      const respuesta = await eliminarSalaChat(sala.id_chat_sala);
      if (respuesta.error) {
        setError(respuesta.message);
        return;
      }
      setAviso(`Se eliminó “${sala.nombre}” y su historial.`);
      setSalaAEliminar(null);
      await cargarSalas();
    } catch (errorDesconocido) {
      setError(errorDesconocido instanceof Error ? errorDesconocido.message : "No se pudo eliminar la sala.");
    } finally {
      setGuardando(false);
    }
  };

  return {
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
  };
};