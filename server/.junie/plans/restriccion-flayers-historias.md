---
sessionId: session-261221-185456-1ic4
---

# Requisitos

### Objetivo
Restringir la subida de flayers para que solo se acepten imágenes verticales con formato de historia de Instagram, validándolo en el backend antes de guardar el archivo.

### Alcance
- Afecta únicamente a `POST /api/flayer`.
- Conserva los formatos aceptados actualmente (`JPEG`, `PNG`, `WebP`), el límite de 2 MB, el almacenamiento en R2 y el flujo de persistencia existente.
- Rechaza archivos que no cumplan la proporción acordada con un error claro.
- Criterio propuesto, pendiente de confirmación: relación 9:16 con una tolerancia pequeña, en vez de aceptar cualquier imagen más alta que ancha.

# Diseño técnico

### Implementación actual
`src/rutas/flayer.ruta.ts` aplica `upload.single("imagen")`; `src/controladores/flayer.controlador.ts` pasa el buffer, MIME, tamaño y nombre a `src/Servicio/flayer.servicio.ts`. El servicio valida MIME y tamaño antes de llamar a R2, y `src/respuestas/flayer.ts` traduce los códigos de servicio a HTTP. No encontré un lector de dimensiones existente en `src/` ni uno declarado en `package.json`.

### Cambios propuestos
- En `src/Servicio/flayer.servicio.ts`, leer las dimensiones del buffer y comprobar la proporción antes de `subirImagenR2`; devolver un código de error específico si no cumple.
- En `src/respuestas/flayer.ts`, mapear ese código a una respuesta de solicitud inválida con un mensaje que indique que se requiere formato vertical de historia.
- Mantener intactos el middleware, los límites y la subida a R2 para imágenes válidas.

### Decisiones y límites
- La proporción exacta debe confirmarse; la recomendación es 9:16 con tolerancia pequeña.
- Como no hay una dependencia de lectura de dimensiones disponible, su incorporación requiere autorización explícita. Este plan no autoriza agregar paquetes.
- No se identificaron pruebas específicas de flayers. Crear archivos nuevos de pruebas también requerirá autorización previa.

# Validación

### Escenarios
- Una imagen válida 9:16 dentro de los formatos y tamaño permitidos supera la validación dimensional y continúa por el flujo existente.
- Imágenes horizontales y verticales fuera de la tolerancia acordada reciben el código de proporción inválida y no llegan a R2.
- Se conservan las respuestas actuales para MIME no permitido y archivos mayores de 2 MB.
- La compilación TypeScript verifica que el nuevo código y el mapa HTTP respeten los contratos existentes.

# Delivery Steps

### ✓ Step 1: Validar proporción de historia antes de subir a R2
El servicio de flayers rechaza imágenes cuya proporción no corresponda al formato de historia acordado, antes de cualquier subida o persistencia.
- Añadir la lectura de dimensiones del buffer en `src/Servicio/flayer.servicio.ts` mediante un lector cuya dependencia haya sido autorizada previamente.
- Comprobar la proporción elegida y devolver un código de error específico ante proporción inválida o dimensiones que no puedan leerse.
- Mantener las validaciones actuales de MIME y tamaño de 2 MB.

### ✓ Step 2: Exponer el error y verificar el flujo de carga
El cliente recibe un error HTTP claro para imágenes que no cumplen, y los casos válidos mantienen el flujo actual.
- Mapear el nuevo código en `src/respuestas/flayer.ts` como solicitud inválida con un mensaje comprensible.
- Verificar que la validación ocurre antes de `subirImagenR2` y que los límites actuales de MIME y tamaño siguen vigentes.
- Ejecutar `npm run build` y comprobar los escenarios de imagen válida, proporción inválida y archivo no legible; cualquier archivo nuevo de pruebas requiere autorización previa.