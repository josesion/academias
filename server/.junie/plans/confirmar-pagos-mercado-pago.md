---
sessionId: session-261130-202223-1xbh
---

# Requisitos

### Objetivo
Completar el prototipo backend de Checkout Pro para que un pago pueda verificarse, quede registrado como comprobante y su estado pueda consultarse desde Postman o la futura app.

### Alcance
- Mantener `id_plan` elegido por el cliente; el importe y la escuela se obtienen del backend y del token, respectivamente.
- Registrar el intento pendiente, enlazarlo con la preferencia y actualizarlo únicamente tras consultar el pago en Mercado Pago.
- Crear la inscripción después de una confirmación verificada; la app consulta el resultado por REST.
- No incluye frontend, cobros reales, OAuth para cuentas de academias, reembolsos ni documento PDF de comprobante.

# Diseño técnico

### Implementación actual
`src/rutas/metodo.pago.ruta.ts` expone el `POST` autenticado. `src/Servicio/metodo.pago.servicios.ts` valida Zod, busca el plan mediante `src/data/metodo.pago.data.ts` y crea la preferencia con `src/utils/fetchMercadoPago.ts`; hoy no existe `notification_url`, webhook ni persistencia del pago. El checkout solo recibe `id_plan` y aún no recibe los datos necesarios para crear la inscripción. `app.ts` ya monta la ruta de método de pago.

`src/data/inscripciones.data.ts` tiene `inscripcionConPagoAlta`, que crea inscripción y movimiento de `detalle_caja` en una transacción. Ese flujo requiere datos de caja y cuenta, por lo que no se debe asumir que el comprobante online ya es un movimiento de caja.

### Decisiones y flujo
- Persistir el ciclo de pago en una tabla nueva `pagos_online`, con referencia interna única, escuela, plan, monto/moneda, estado, IDs del proveedor y los datos mínimos necesarios para terminar la inscripción. El SQL se aplicará con el migrador idempotente del proyecto, solo en la BD local de desarrollo.
- Configurar `notification_url` pública. La ruta de notificación no depende de la cookie: valida la firma del webhook y luego consulta el pago directamente a Mercado Pago con la credencial privada. No confía en el estado recibido en el cuerpo del aviso.
- Hacer idempotente el procesamiento de avisos repetidos. Verificar referencia, importe y moneda contra el intento guardado antes de actualizar el pago o crear la inscripción.
- La app consulta un endpoint autenticado de estado; devuelve estado y datos del comprobante asociados a la escuela, sin considerar el retorno del navegador como confirmación.
- Guardar como comprobante un registro verificable (ID de pago/preferencia, importe, moneda, estado y fecha); no se promete un PDF de Mercado Pago.

```mermaid
graph LR
  App --> Checkout
  Checkout --> Servicio
  Servicio --> Data
  Servicio --> MercadoPago
  MercadoPago --> Webhook
  Webhook --> Verificacion
  Verificacion --> MercadoPago
  Verificacion --> PagosOnline
  Verificacion --> Inscripcion
  App --> EstadoREST
  EstadoREST --> PagosOnline
```

### Archivos y riesgos
- Extender `src/squemas/metodo.pago.ts`, `src/tipados/metodo.pago.ts`, `src/data/metodo.pago.data.ts`, `src/Servicio/metodo.pago.servicios.ts`, `src/controladores/metodo.pago.controlador.ts` y `src/respuestas/metodo.pago.ts`; agregar `consultas.data/pagos_online.sql`.
- Agregar la ruta y capas del webhook siguiendo el patrón existente, y registrarla en `src/app.ts`; ampliar `fetchMercadoPago.ts` para consultar el pago y devolver errores genéricos adecuados a GET/POST. Retirar el `console.log` que imprime la respuesta completa.
- Añadir configuración de URL pública del webhook y secreto de firma al entorno local, sin guardar secretos en el repositorio. Para probar desde localhost se necesita un túnel HTTPS accesible por Mercado Pago.
- El token actual es global y de prueba: no implementa recepción de fondos por academia. Además, `inscripcionConPagoAlta` requiere caja/cuenta; definir su contabilización online antes de registrar automáticamente el movimiento en `detalle_caja`.

# Validación

### Escenarios
- Construir con `npm run build` y aplicar la migración solo en la BD local usando `npm run migrar`.
- Desde Postman, crear el checkout y comprobar que el intento pendiente guarda el importe del plan obtenido del backend y una referencia interna; verificar que el token no aparece en respuestas ni logs.
- Probar notificaciones válidas, firma inválida, pago no aprobado, discrepancia de monto/referencia y notificación repetida. Solo la consulta confirmada a Mercado Pago puede marcar aprobado.
- Consultar el estado desde el endpoint de polling antes y después del webhook; confirmar aislamiento por escuela y que la inscripción no se genera para pagos pendientes/rechazados.
- Validar la creación de inscripción una sola vez para un pago aprobado y revisar explícitamente el requisito de caja/cuenta para cualquier movimiento en `detalle_caja`.
- Las pruebas contra Mercado Pago requieren credenciales sandbox y una URL HTTPS pública; las demás validaciones no necesitan una llamada real al proveedor.

# Delivery Steps

### ✓ Step 1: Persistir intentos de pago y datos de inscripción pendientes
Cada checkout queda asociado a un intento persistente y recuperable antes de ir a Mercado Pago.
- Agregar `consultas.data/pagos_online.sql` con referencia interna única, escuela, plan, importe/moneda, estado y campos de conciliación con Mercado Pago.
- Extender `src/data/metodo.pago.data.ts` con operaciones para crear y consultar el intento; mantener SQL y acceso a BD en Data.
- Extender Zod y los tipos de `metodo.pago` para recibir `id_plan` y los datos mínimos de inscripción que hoy no llegan al checkout; tomar escuela del token y precio del plan de la BD.
- Probar migración local, rechazo de plan no disponible y protección frente a referencias duplicadas.

### ✓ Step 2: Vincular el checkout con el intento y configurar el aviso
La preferencia sandbox contiene una referencia interna y una URL pública para notificaciones de Mercado Pago.
- Actualizar `src/Servicio/metodo.pago.servicios.ts` para guardar el intento, crear la preferencia con `external_reference` y `notification_url`, y guardar el ID de preferencia asociado.
- Ampliar `src/utils/fetchMercadoPago.ts` para admitir la comunicación requerida sin filtrar credenciales ni respuestas completas; retirar el `console.log` actual de la respuesta.
- Leer la URL del webhook y los secretos desde variables de entorno locales, sin incorporarlos al repositorio.
- Verificar por Postman que se devuelve la URL sandbox y que existe un intento pendiente; comprobar que `MERCADO_PAGO_OK` sigue significando preferencia creada, no pago efectuado.

### ✓ Step 3: Recibir y verificar notificaciones de pago
El backend actualiza el estado solo después de validar el aviso y consultar el pago en Mercado Pago.
- Crear la ruta pública y sus capas controlador/servicio para el webhook; registrarla desde `src/app.ts` sin exigir cookie de sesión.
- Validar la firma y consultar el pago por API con `fetchMercadoPago`; comparar referencia, escuela, monto y moneda con el intento persistido.
- Extender Data para actualizar el estado de forma idempotente y conservar IDs/fecha del pago; avisos repetidos no duplican cambios.
- Probar firma inválida, payload incompleto, estados no aprobados, discrepancias y reintentos, sin usar como prueba el cuerpo recibido por sí solo.

### * Step 4: Finalizar la inscripción después de la aprobación
Solo un pago verificado como aprobado puede completar el flujo de inscripción, y un reintento no crea duplicados.
- Implementar en Servicio la transición de pago verificado a inscripción y reutilizar el patrón transaccional de `src/data/inscripciones.data.ts` donde aplique.
- Guardar el comprobante digital en `pagos_online` con ID de proveedor, importe, moneda, estado y fecha de confirmación.
- Mantener separado el estado del pago de la contabilización en `detalle_caja`; esta última requiere resolver cuenta Mercado Pago y requisito de caja abierta antes de escribir movimientos.
- Validar que pagos pendientes/rechazados no creen inscripción y que un webhook repetido no cree una segunda inscripción.

###   Step 5: Exponer el estado para consulta desde la app
Postman y la futura app pueden consultar el estado persistido sin confiar en la página de retorno de Mercado Pago.
- Añadir un endpoint autenticado de consulta en `src/rutas/metodo.pago.ruta.ts` y conectarlo con controlador, servicio y Data existentes.
- Limitar la búsqueda a la escuela asociada al token y responder estado más datos no sensibles del comprobante.
- Probar consulta pendiente, aprobada y rechazada, ID inexistente y acceso desde otra escuela; documentar la secuencia Postman con webhook HTTPS de sandbox.