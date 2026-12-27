# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Usuario principal:** Personas que gestionan una academia de baile o un gimnasio y necesitan resolver tareas administrativas.
- **Otros perfiles presentes:** Alumnado y administradores de ELPHIS tienen áreas propias en la aplicación. La portada también menciona a profesores independientes, pero no se confirmó si son un público prioritario.

## Product Purpose

ELPHIS busca agilizar las tareas administrativas de gimnasios y academias de baile.

## Positioning

Pendiente de definir. Se confirmó el propósito general, pero no una característica o mecanismo diferenciador frente a otras soluciones.

## Operating Context

- Aplicación web en español, con portada pública y áreas autenticadas según el rol.
- La interfaz contempla flujos para gestores, alumnado y administradores de ELPHIS.

## Capabilities and Constraints

- La interfaz actual cubre gestión de alumnos e inscripciones, horarios, profesores y salas, caja, asistencias, planes y escuelas.
- Las salas grupales de chat pertenecen a una academia; las administra su rol `usuario` y acceden alumnos con inscripción activa no vencida. Los tutores representan a menores solo con vínculo activo y elegibilidad propia del menor; el historial queda guardado y los mensajes son de texto.
- En la primera versión del chat no se incluyen mensajes privados, salas entre academias, medios, reacciones, confirmaciones de lectura ni estado de escritura.
- No se confirmó una métrica cuantitativa de éxito ni restricciones adicionales específicas del producto.

## Brand Commitments

- Nombre usado en el producto: ELPHIS.
- El idioma de la interfaz y la comunicación del proyecto es español.

## Evidence on Hand

- `index.html`: nombre del producto y descripción pública de sus funciones.
- `src/pagina/publico/inicio/Inicios.tsx`: funciones presentadas en la portada.
- `src/App.tsx`: rutas públicas y áreas separadas por rol.
- `specs/013-foco-visible/spec.md` y `specs/016-accesibilidad-formularios/spec.md`: criterios de accesibilidad documentados.

## Product Principles

- Aún no se confirmaron principios estratégicos adicionales; no se infieren del código.

## Accessibility & Inclusion

- El repositorio documenta criterios de foco visible por teclado y zoom en `specs/013-foco-visible/spec.md`, además de etiquetas y anuncios de errores de formularios, encabezados y enlace de salto en `specs/016-accesibilidad-formularios/spec.md`.
- No se estableció un estándar general ni una necesidad de accesibilidad específica del producto.