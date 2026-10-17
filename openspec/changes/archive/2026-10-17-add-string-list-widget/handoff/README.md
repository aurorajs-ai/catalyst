# Handoff: campo de lista `string[]` (Aurora Catalyst)

## Overview
Componente de formulario para campos `string[]` con muchos elementos (decenas o cientos), donde un campo de chips no sirve. En el formulario ocupa una línea de 32px con un resumen («26 elementos en el listado»). La gestión (buscar, añadir uno o varios, eliminar, reordenar) se hace en un dialog (modo `dialog`) o en un panel desplegable dentro del propio formulario (modo `inline`).

Ejemplos de uso en Aurora: URIs de redirección de un cliente OAuth, scopes permitidos, dominios, IPs autorizadas.

## About the Design Files
`Campo Lista.dc.html` es una **referencia de diseño hecha en HTML/React**: un prototipo que muestra el aspecto y el comportamiento esperados, no código de producción. La tarea es **recrearlo en el frontend de Aurora (Angular + spartan-ng, directivas `hlm*` de `libs/ui`)** siguiendo los patrones del repo: un componente standalone que implemente `ControlValueAccessor` para funcionar con Reactive Forms.

Las capturas de `screenshots/` son la referencia visual. El prototipo solo se ve bien dentro del proyecto de diseño (carga el design system desde `_ds/`), así que este README y las capturas deben bastar.

## Fidelity
**Alta fidelidad.** Usa los tokens y componentes de Aurora (estilo spartan *nova*). Monta con las primitivas existentes (`hlmBtn`, `hlmInput`, `hlmInputGroup`, `hlmTextarea`, `hlmDialog`, `hlmBadge`, `hlmKbd`, iconos de `@ng-icons/lucide`); no restyles a mano.

---

## API propuesta

```ts
@Component({ selector: 'au-string-list', ... })
export class StringListComponent implements ControlValueAccessor {
  mode = input<'dialog' | 'inline'>('dialog');
  label = input<string>();                 // también título del dialog
  placeholder = input('Buscar o añadir elemento…');
  insertPosition = input<'end' | 'start'>('end');
  sortable = input(false);                 // reordenar arrastrando
  alphabetical = input(false);             // siempre ordenado A→Z; anula sortable
  bulkAdd = input(true);                   // pegado múltiple + «Añadir en bloque»
  separators = input<RegExp>(/[\n,;]+/);
  validator = input<(v: string) => string | null>(); // opcional, mensaje de error por elemento
  readonly = input(false);
}
```

Valor: `string[]`. `writeValue`, `registerOnChange`, `registerOnTouched` y `setDisabledState` (disabled = solo lectura).

### Reglas entre opciones
- `alphabetical = true` **anula** `sortable` e `insertPosition`: el array se guarda siempre ordenado con `localeCompare(…, 'es', { sensitivity: 'base' })`. Si llegan los dos a `true`, gana `alphabetical`; conviene avisarlo en desarrollo con un `console.warn`.
- `insertPosition` decide dónde se guardan los nuevos en el **array**. No afecta a dónde se **ven** (ver «Orden de visualización»).
- `bulkAdd = false`: los separadores no se interpretan. Un texto con comas es un único valor, el pegado es normal y no hay botón «Añadir en bloque».

---

## Screens / Views

### 1. Disparador (modo `dialog`) — `screenshots/01-disparador-estados.png`
- Misma altura que el resto de inputs: **32px** (`h-8`), `border: 1px solid var(--input)`, `rounded-lg` (10px), `padding: 0 3px 0 10px`, flex fila, `align-items:center`, `gap: 8px`.
- Contenido en una sola línea:
  1. Icono `lucide-list` 16px, `--muted-foreground`.
  2. Zona clicable (abre el dialog, `flex:1; min-width:0; white-space:nowrap`): `"{n} elementos en el listado"` (singular: `"1 elemento en el listado"`), 14px `--foreground`. Al lado, una vista previa en mono 12px `--muted-foreground` con ellipsis: los 2 primeros valores separados por coma + `" y {n-2} más"`.
  3. `hlmBtn variant="ghost" size="xs"` (24px): icono `lucide-plus` 16px + **"Añadir"**. Abre el dialog con el foco en el buscador.
- Label encima (14px medium) y hint debajo (12px muted), como el resto de campos.

**Estados**
- **Vacío**: borde `dashed`; texto `"Sin elementos en el listado"` en muted; botón "Añadir".
- **Solo lectura / disabled**: fondo `--muted`; botón `ghost xs` **"Ver"**. El dialog se abre sin buscador de añadir, sin papeleras y sin footer de acciones (solo búsqueda y lista).
- **Error** (p. ej. `Validators.required` con array vacío): borde `--destructive` + ring de 3px `color-mix(in oklch, var(--destructive) 20%, transparent)`. El mensaje va debajo, 12px en destructive (`"Añade al menos un elemento."`).
- Foco: ring estándar de Aurora (3px `--ring`/50% + borde `--ring`).

### 2. Dialog — `02-dialog.png`
- `hlmDialog`: ancho máx. 32rem, padding 24px, `rounded-xl`, `shadow-lg`.
- Título = `label`. Descripción: `"Busca, añade o elimina elementos. Pega una lista en el buscador para añadir varios a la vez."` (con `bulkAdd=false`: `"Busca, añade o elimina elementos."`).
- Cuerpo (columna, `gap: 12px`):
  1. Fila (`gap: 8px`): `hlmInputGroup` con `lucide-search` delante y el input (`flex:1`, autofocus) + `hlmBtn variant="outline"` **"Añadir en bloque"** (solo con `bulkAdd`).
  2. Mensajes bajo el input, 12px, `margin-top:-4px`: error en `--destructive` y resultado en `--foreground` (`"3 elementos añadidos · 1 duplicado ignorado."`).
  3. Fila meta, 12px muted: `"{n} elementos"` o, con búsqueda, `"{k} coincidencias de {n}"`. A la derecha, si hay eliminados pendientes, el enlace `"Restaurar eliminados"` (12px foreground, subrayado en hover).
  4. **Lista**: `border 1px var(--border)`, `rounded-lg`, `max-height: 300px`, `overflow:auto`.
     - **Fila de acción «añadir»** (ver reglas): icono plus + `Añadir «valor»` o `Añadir {n} elementos` + `hlmKbd` "Enter". Padding `8px 12px`, borde inferior, hover `bg-muted`. Siempre arriba.
     - **Fila de elemento**: `min-height: 36px`, `padding: 4px 4px 4px 12px`, `gap: 8px`, borde inferior hairline, hover `bg-muted`. El valor va en **mono 13px** con ellipsis (`flex:1; min-width:0`). A la derecha:
       - Normal: `hlmBtn ghost icon-sm` con `lucide-trash-2`, color muted, `aria-label="Eliminar"`.
       - Añadido en esta sesión: `hlmBadge variant="success"` **"Nuevo"** + papelera (si se borra, desaparece directamente).
       - Eliminado pendiente: texto tachado en muted + `hlmBtn ghost sm` **"Deshacer"**.
       - Con `sortable`: asa `lucide-grip-vertical` 16px muted a la izquierda (`cursor: grab`, `margin-left:-4px`).
     - Sin resultados: `"Ningún elemento coincide con la búsqueda."`, centrado, 14px muted, padding 24px.
  5. Footer (`margin-top: 12px`, `gap: 8px`): a la izquierda, un resumen 12px muted (`"2 añadidos · 1 eliminado"` o `"Sin cambios"`); a la derecha, `Cancelar` (outline) y `Aplicar` (default, deshabilitado sin cambios).

Capturas de estados: `03-dialog-cambios-pendientes.png` (Nuevo + tachados), `04-dialog-busqueda.png` (filtrado), `05-dialog-pegado.png` (pegado múltiple con mensaje), `06-dialog-en-bloque.png`, `09-dialog-ordenable.png` (asa + indicador de inserción).

### 3. Modo «Añadir en bloque» — `06-dialog-en-bloque.png`
Sustituye el buscador y la lista (el footer del dialog se mantiene):
- `hlmTextarea` de 10 filas, **mono 13px**, placeholder `"Un elemento por línea"`, autofocus.
- Error opcional debajo (12px destructive).
- Fila: a la izquierda, texto 12px muted: `"{n} elementos detectados · {k} ya en el listado"` (vacío: `"Separa los elementos por saltos de línea, comas o punto y coma."`). A la derecha, `hlmBtn ghost sm` **"Volver"** y `hlmBtn secondary sm` **"Añadir {nuevos}"**, deshabilitado si no hay nuevos.
- «Añadir» incorpora los elementos y vuelve a la lista mostrando el mensaje de resultado.

### 4. Modo `inline` — `07-inline.png`, `08-inline-pegado-deshacer.png`
- Caja con borde `--input`, `rounded-lg`, `overflow:hidden`.
- Cabecera clicable (padding `10px 12px`, hover `bg-muted`): `chevron-down`/`chevron-right` 16px + `"{n} elementos en el listado"` 14px medium. Cuando está plegada, `"Mostrar"` a la derecha (12px muted).
- Desplegado, separado por `border-top`, un bloque con padding 12px y `gap: 8px`: buscador + «Añadir en bloque», mensajes y línea meta (`"Escribe para filtrar. Enter añade si no existe."` o el recuento de coincidencias).
- Lista con `border-top`, `max-height: 320px`. Las filas son iguales que en el dialog, pero el botón es `lucide-x` y no hay estado tachado.
- **Eliminar es inmediato**. Aparece una barra inferior (`border-top`, `bg-muted`, padding `4px 4px 4px 12px`) con `Eliminado «valor»` (12px muted) + `ghost sm` "Deshacer", que lo devuelve a su índice original. La barra solo guarda el último borrado y desaparece al añadir.
- Hint del campo: `"Los cambios se aplican al formulario al momento; se guardan con el botón Guardar de la página."`
- Usar cuando el formulario ya está dentro de un dialog o Sheet, para no apilar modales.

---

## Interactions & Behavior

### Abrir y cerrar (modo `dialog`)
- Al abrir se crea un **borrador** a partir del valor actual; la búsqueda, los mensajes y el modo en bloque se reinician.
- **Aplicar**: el valor pasa a ser el borrador sin los eliminados (ordenado si `alphabetical`). Se cierra el dialog y se llama a `onChange` + `onTouched`.
- **Cancelar**, la X, Escape o un clic fuera: se descarta el borrador.

### Buscar
- Filtra con `includes` sin distinguir mayúsculas. Si el texto contiene separadores (y `bulkAdd`), no filtra: se trata como entrada múltiple.
- Al escribir se borran los mensajes de error y de resultado.

### Añadir (Enter o fila de acción)
1. Divide por `separators` (si `bulkAdd`), hace trim, descarta vacíos y quita duplicados de la propia entrada.
2. Un valor que estaba marcado como eliminado (pendiente) se **restaura** en vez de duplicarse.
3. Los valores que ya existen se ignoran.
4. Los nuevos se insertan según `insertPosition` y se marcan como «Nuevo».
5. Mensajes:
   - Todo duplicado: error `«x» ya está en el listado.` (uno) o `Todos los elementos ya están en el listado.` (varios). El texto del input se mantiene.
   - Varios añadidos: `"{n} elementos añadidos · {k} duplicados ignorados."` (la segunda parte solo si `k > 0`). El input se vacía.
- La fila «Añadir…» solo aparece si hay texto y son varios valores o el valor exacto aún no existe.
- Si hay `validator`, los valores inválidos no se añaden y el error se muestra bajo el input (`"«x» no es una URI válida."`). En una entrada múltiple se añaden los válidos y se informa de los rechazados.

### Pegado múltiple (`bulkAdd`)
- En el `paste` del buscador, si el texto del portapapeles tiene **2 o más** elementos, `preventDefault()` y se añaden directamente, con el mensaje de resultado. Es necesario porque un `<input>` elimina los saltos de línea al pegar; así funciona copiar una columna de Excel.
- Un único elemento se pega con normalidad y luego se puede buscar o añadir.

### Eliminar
- Dialog: marca la fila como pendiente (tachado + «Deshacer»); un elemento «Nuevo» se quita directamente. «Restaurar eliminados» deshace todos.
- Inline: se borra al momento y aparece la barra de deshacer.

### Orden de visualización
- `alphabetical`: la lista se ve ordenada A→Z; los nuevos aparecen en su posición con «Nuevo».
- `sortable`: la lista se ve en el orden real del array; los nuevos aparecen donde se insertan (`insertPosition`).
- Ninguno: los añadidos en esta sesión se ven **arriba** (el más reciente primero) y el resto en el orden del array. Se guardan según `insertPosition` (por defecto al final).

### Reordenar (`sortable`)
- Se arrastra toda la fila, con el asa como indicador. Mientras se arrastra, una línea de 2px `--primary` marca el destino (encima si sube, debajo si baja).
- **Desactivado mientras hay una búsqueda** (los índices no son los reales).
- En Angular: `@angular/cdk/drag-drop` (`cdkDropList` + `cdkDrag` + `cdkDragHandle`, `moveItemInArray`).
- Accesibilidad (no está en el prototipo, hay que añadirlo): con el foco en el asa, **Alt+↑ / Alt+↓** mueve el elemento y se anuncia con `LiveAnnouncer` (`"Movido a la posición 3 de 26"`).

### Por qué guardar al final por defecto
Los elementos existentes conservan su índice, los diffs y la auditoría muestran solo lo nuevo, y no cambia el elemento `[0]` (algunos sistemas OAuth lo usan como predeterminado).

### Movimiento
Animaciones de `hlmDialog` (fade + subida de 4px). Hover y color con transiciones de 120–180ms. Nada más.

### Rendimiento
Con más de unos cientos de elementos, virtualizar la lista con `cdk-virtual-scroll-viewport` (`itemSize = 36`). La virtualización y el drag & drop del CDK no se combinan bien: si hace falta todo, limitar `sortable` a listas pequeñas.

---

## State Management
Estado interno (signals):
- `value: string[]`: el valor del control.
- `open` (dialog) / `expanded` (inline).
- `draft: { value: string; status: 'kept' | 'added' | 'removed'; addedAt?: number }[]`, solo en modo dialog.
- `query`, `error`, `info`.
- `bulkMode: boolean`, `bulkText: string`.
- `sessionAdded: string[]`, solo en modo inline, para el badge «Nuevo» y el orden de visualización.
- `lastRemoved: { value: string; index: number } | null`, solo en modo inline.
- Derivados (`computed`): `visibleRows`, `matches`, `canAdd` / `addLabel`, `bulkStats` y `summary` («2 añadidos · 1 eliminado»).

No hay carga de datos: el componente trabaja sobre el valor del formulario.

## Design Tokens
Variables de Aurora tal cual (`frontend/src/styles.css`); funcionan con los temas neutral y avvale:
- Colores: `--background`, `--foreground`, `--muted`, `--muted-foreground`, `--border`, `--input`, `--ring`, `--primary`, `--destructive`, `--popover`. Badge «Nuevo» = variante `success` existente.
- Radios: `--radius-lg` (10px) para controles y lista; `--radius-xl` (14px) para el dialog.
- Alturas: 32px (disparador, input, botones default), 28px (`sm`, `icon-sm`), 24px (`xs`), filas de 36px.
- Tipografía: system sans 14px; 12px para meta, hints y mensajes; JetBrains Mono 13px para valores y textarea, 12px para la vista previa.
- Espaciado: gap 8px entre controles, 12px entre bloques del dialog, padding de fila `4px 4px 4px 12px`.

## Copy (es)
`"{n} elementos en el listado"` · `"Sin elementos en el listado"` · `"Añadir"` · `"Ver"` · `"Buscar o añadir elemento…"` · `"Añadir en bloque"` · `"Un elemento por línea"` · `"Añadir «x»"` · `"Añadir {n} elementos"` · `"{k} coincidencias de {n}"` · `"Restaurar eliminados"` · `"Nuevo"` · `"Deshacer"` · `"Eliminado «x»"` · `"Ningún elemento coincide con la búsqueda."` · `"«x» ya está en el listado."` · `"Todos los elementos ya están en el listado."` · `"{n} elementos añadidos · {k} duplicados ignorados."` · `"{n} elementos detectados · {k} ya en el listado"` · `"Volver"` · `"Cancelar"` · `"Aplicar"` · `"Sin cambios"` · `"Añade al menos un elemento."`
Pásalos por i18n (`public/i18n/**`), con plurales.

## Assets
Solo iconos Lucide: `list`, `plus`, `search`, `trash-2`, `x`, `chevron-down`, `chevron-right`, `grip-vertical`.

## Files
- `Campo Lista.dc.html`: prototipo interactivo con el modo dialog (1a, con los estados del disparador), el modo inline (1b) y las recomendaciones. Las opciones `insertPosition`, `sortable`, `alphabetical` y `bulkAdd` se cambian desde su panel Tweaks.
- `screenshots/`:
  - `01-disparador-estados.png`: disparador normal, vacío, solo lectura y error.
  - `02-dialog.png`: dialog recién abierto.
  - `03-dialog-cambios-pendientes.png`: elemento nuevo y eliminado pendiente.
  - `04-dialog-busqueda.png`: búsqueda con coincidencias.
  - `05-dialog-pegado.png`: pegado múltiple con mensaje de resultado.
  - `06-dialog-en-bloque.png`: modo «Añadir en bloque».
  - `07-inline.png`: modo inline desplegado.
  - `08-inline-pegado-deshacer.png`: inline tras pegar y eliminar (barra de deshacer).
  - `09-dialog-ordenable.png`: `sortable` con asas e indicador de inserción.

(En las capturas del dialog la lista está acortada para que quepa el footer; el `max-height` real es 300px.)
