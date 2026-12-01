---
name: ELPHIS
description: "Sistema visual compartido para la gestión de academias y gimnasios."
colors:
  mineral-ground: "#EEF2F4"
  paper-surface: "#FFFFFF"
  quiet-surface: "#F7F9FA"
  soft-hover: "#E5EDF2"
  deep-ink: "#173047"
  secondary-ink: "#4D6477"
  subdued-ink: "#586F82"
  primary-blue: "#123F63"
  clear-blue: "#08789A"
  status-success: "#246543"
  status-warning: "#805000"
  status-error: "#AD2434"
  gym-mineral-ground: "#EFF3EF"
  gym-surface: "#F6F9F5"
  gym-soft-hover: "#E5EEE4"
  gym-ink: "#20382E"
  gym-secondary-ink: "#4D6357"
  gym-subdued-ink: "#566C60"
  gym-primary-green: "#285C43"
  gym-secondary-green: "#3F7139"
  gym-active-lime: "#C6F24E"
typography:
  display:
    fontFamily: "Plus Jakarta Sans, Inter, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Plus Jakarta Sans, Inter, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.15
  title:
    fontFamily: "Plus Jakarta Sans, Inter, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.15
  body:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.5
  measure:
    fontFamily: "JetBrains Mono, monospace"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.4
  gym-headline:
    fontFamily: "Arial Narrow, Arial, Helvetica, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 700
    lineHeight: 1.15
rounded:
  sm: "8px"
  md: "12px"
  lg: "16px"
components:
  button-primary:
    backgroundColor: "{colors.primary-blue}"
    textColor: "{colors.paper-surface}"
    rounded: "{rounded.sm}"
    padding: "10px 16px"
    height: "44px"
  button-neutral:
    backgroundColor: "{colors.paper-surface}"
    textColor: "{colors.deep-ink}"
    rounded: "{rounded.sm}"
    padding: "10px 16px"
    height: "44px"
  button-success:
    backgroundColor: "{colors.status-success}"
    textColor: "{colors.paper-surface}"
    rounded: "{rounded.sm}"
    padding: "10px 16px"
    height: "44px"
  input-default:
    backgroundColor: "{colors.quiet-surface}"
    textColor: "{colors.deep-ink}"
    rounded: "{rounded.sm}"
    padding: "10px 12px"
    height: "44px"
  card-default:
    backgroundColor: "{colors.paper-surface}"
    rounded: "{rounded.md}"
    padding: "18px"
  attendance-track:
    backgroundColor: "{colors.paper-surface}"
    textColor: "{colors.deep-ink}"
    rounded: "{rounded.md}"
    padding: "16px"
  navigation-default:
    backgroundColor: "{colors.paper-surface}"
    textColor: "{colors.deep-ink}"
    padding: "10px 24px"
---

# Design System: ELPHIS

## Overview

**Creative North Star: "Pista compartida"**

ELPHIS ordena el trabajo diario de gestores de academias de baile y gimnasios, que alternan entre tareas detalladas en computadora y acciones rápidas desde el teléfono. El sistema ofrece un marco compartido de superficies minerales, tinta azul profunda y señales cromáticas legibles, preservando la marca y la diferencia entre rubros.

La asistencia diaria aporta el gesto reconocible del producto: “En curso → Próxima” aparece donde los datos existentes permiten identificar una clase activa y la que sigue. El resto de cada superficie conserva la organización familiar de una aplicación web. La portada presenta el producto con contenido verificado; el acceso permite iniciar sesión; el portal del alumnado, la consola administrativa y el manual conservan jerarquías apropiadas a sus tareas.

**Key Characteristics:**
- Base clara mineral con tinta azul para orientar y priorizar acciones.
- Colores de estado reservados para comunicar éxito, advertencia y error.
- Variante Gym verde y lima claramente diferenciada de academias de baile.
- Una señal temporal compartida, aplicada solo cuando la información existe.

## Colors

La paleta base pasa de fondos minerales claros a tinta azul profunda; los colores de estado comunican situaciones reales y no funcionan como decoración. El tema Gym conserva una identidad verde propia con lima para la selección activa.

### Primary
- **Tinta azul profunda** (`colors.primary-blue`): acciones principales, foco de navegación y selección en la experiencia base.

### Secondary
- **Azul de señal** (`colors.clear-blue`): enlaces, foco visible e indicadores secundarios de la base.

### Neutral
- **Suelo mineral**, **papel claro**, **superficie tenue** y **hover suave** (`colors.mineral-ground`, `colors.paper-surface`, `colors.quiet-surface`, `colors.soft-hover`): ordenan fondo, paneles y estados de interacción.
- **Tinta profunda**, **tinta secundaria** y **tinta atenuada** (`colors.deep-ink`, `colors.secondary-ink`, `colors.subdued-ink`): establecen lectura, metadatos y controles deshabilitados.

### Estados
- **Éxito**, **advertencia** y **error** (`colors.status-success`, `colors.status-warning`, `colors.status-error`) identifican estados semánticos y se acompañan de texto.

### Variante Gym
- Gym usa un suelo mineral con superficies claras, tinta verde oscura y verde secundario (`colors.gym-mineral-ground`, `colors.gym-surface`, `colors.gym-ink`, `colors.gym-primary-green`, `colors.gym-secondary-green`).
- La lima (`colors.gym-active-lime`) señala selección activa en navegación; no sustituye los colores de estado.

### Named Rules
**The Semantic Signal Rule.** Reservá los colores de éxito, advertencia y error para estados reales; las etiquetas y el texto siempre nombran la situación.

## Typography

**Display Font:** Plus Jakarta Sans (con Inter y fuentes de sistema como respaldo).
**Body Font:** Inter (con fuentes de sistema como respaldo).
**Label/Mono Font:** JetBrains Mono para identificadores, horas y datos de medición; los rótulos generales usan Inter.
**Gym Headline:** Arial Narrow (con Arial y Helvetica como respaldo cuando Gym está activo).

**Character:** Plus Jakarta Sans da presencia a los títulos sin competir con la interfaz; Inter sostiene lectura y controles. La variante Gym estrecha únicamente la voz de los encabezados, no el texto continuo.

### Hierarchy
- **Display:** título de página, con peso firme y escala superior.
- **Headline:** encabezado de sección o de tarea, subordinado al título principal.
- **Title:** encabezados de tarjeta y subtítulos de operación.
- **Body:** lectura e interacción con interlineado cómodo y ancho moderado; el texto documental conserva una columna de lectura.
- **Label:** rótulos generales en Inter; JetBrains Mono se limita a valores identificadores o medibles.

### Named Rules
**The Measure Rule.** La tipografía monoespaciada identifica datos que se leen como código, hora o medida; no reemplaza las etiquetas ni el texto de lectura.

## Layout

La navegación conserva el patrón web conocido de cabecera superior y se compacta en ventanas estrechas. Cada superficie mantiene su propia composición: portada para presentar, paneles para operar y una columna cómoda para leer las guías. El diseño se prueba en escritorio y a 375px; las tablas y controles se reorganizan en lugar de comprimir sus columnas.

En el flujo de asistencia, la información de clase en curso precede a la próxima cuando los datos disponibles lo permiten. No se inventan horarios, clases, imágenes ni contenidos para completar ese patrón.

### Named Rules
**The Shared Track Rule.** Mostrá “En curso → Próxima” únicamente donde la información existente identifica ambos momentos.

## Elevation & Depth

La jerarquía se apoya primero en fondos, tintes y bordes completos. Las sombras suaves separan elementos flotantes como navegación, menús y diálogos; las tarjetas de contenido en flujo no dependen de una sombra para ser reconocibles. Los desenfoques decorativos y los brillos ambientales no forman parte del tratamiento base.

### Shadow Vocabulary
- **Sombra baja** (`--sombra-sm`): separación sutil en navegación y superficies que flotan sobre el contenido.
- **Sombra media** (`--sombra-md`): capas o controles desplegados que necesitan distinguirse del flujo.
- **Sombra alta** (`--sombra-lg`): superposición puntual; no es la sombra predeterminada de las tarjetas.

### Named Rules
**The Surface-First Rule.** Diferenciá primero por superficie y borde; usá sombra solo cuando la elevación espacial ayude a entender una capa.

## Shapes

Las esquinas usan tres radios suaves: pequeños para controles, medios para tarjetas y grandes para paneles. Las variantes se expresan mediante un borde completo o un tinte de superficie, no mediante una franja decorativa en un solo lado. Las acciones principales y controles de kiosco conservan áreas táctiles de al menos 44px.

## Components

Los componentes comparten estados claros, foco visible y una respuesta breve; su jerarquía responde a la tarea de cada pantalla.

### Buttons
- **Primary:** tinta azul profunda con texto claro; el tamaño táctil mínimo es 44px.
- **Neutral:** superficie clara, borde fino y texto de tinta; conserva la misma altura de acción.
- **Success / Destructive:** verde semántico para confirmar un éxito real y rojo semántico para acciones destructivas.
- **Hover / Focus / Disabled:** el hover cambia superficie y borde, el foco de teclado es visible y los controles deshabilitados mantienen legibilidad.

### Cards / Containers
- **Background:** papel claro sobre suelo mineral, con borde fino.
- **State:** éxito, advertencia y error se expresan con tintes y bordes completos junto al texto del estado.
- **Shadow:** las tarjetas en flujo no dependen de elevación; los diálogos y menús sí pueden separarse del fondo.

### Inputs / Fields
- **Style:** superficie tenue, borde visible, radio pequeño y altura de control compartida.
- **Mobile:** texto de entrada a 16px para evitar el zoom automático de navegadores móviles.
- **Focus / Error:** borde y anillo de foco visibles; los errores permanecen asociados al campo y conservan sus mensajes.

### Navigation
- **Style:** cabecera superior clara con marca, enlaces según rol y una indicación clara de la ruta activa.
- **Gym:** las opciones activas usan verde y lima; la administración de ELPHIS permanece en su propio contexto de plataforma.

### Attendance Track
- **State:** el kiosco presenta “En curso” antes de “Próxima” cuando los datos de horario ya están disponibles; PIN, QR y los estados de asistencia conservan sus flujos existentes.

### Documentation Frame
- **Reading:** el índice orienta dentro de la guía y el contenido permanece en una columna; callouts, listas y ejemplos usan patrones de documento reconocibles.

## Do's and Don'ts

### Do:
- **Do**: Usá los colores semánticos para comunicar estados reales y acompañalos de texto.
- **Do**: Conservá la marca ELPHIS y la variante Gym en todas las superficies donde corresponda.
- **Do**: Respetá foco visible, reducción de movimiento y objetivos táctiles mínimos de 44px.
- **Do**: Adaptá cada composición a presentación, operación o lectura, sin repetir una plantilla única.

### Don't:
- **Don't**: Inventar imágenes, afirmaciones, datos, horarios o funciones para completar una pantalla.
- **Don't**: Convertir el azul, el verde o la lima en decoración sin relación con una acción o estado.
- **Don't**: Usar sombras, franjas laterales, desenfoques o animación repetida como sustitutos de jerarquía.
- **Don't**: Cambiar rutas, permisos, APIs, validación o comportamiento de formularios al aplicar el sistema visual.