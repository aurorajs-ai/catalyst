## Context

`grid-elements-manager` se ha referenciado en YAMLs de Aurora durante meses pero
el codegen lo skippea con `console.warn` desde SPEC-09. La razón histórica era
que el widget asumía nested-writes en el backend (un padre que persiste sus
hijos en una sola transacción), y `aurora-core-back` no los soporta — eso es
el blocker de SPEC-10.

La exploración con el user reveló que el modelo correcto NO es nested-writes.
Es:

- El widget vive solo en mode `edit` del padre (cuando el padre ya tiene id).
- Cada CRUD del child es una mutation INDEPENDIENTE al servidor — el form
  del padre y el widget viven vidas separadas.
- El padre no se entera de los cambios del widget; el widget no se entera
  de los cambios del padre.
- El widget es básicamente una `<au-{child}-list>` embebida, scoped por la
  FK al padre.

Aurora ya tiene 90% de la maquinaria necesaria: el `*-list.component.ts.eta`
con dialog mode (SPEC-08) tiene paginación, búsqueda, filtros, dialog con
form embebido, delete confirm. Solo le falta:

- Un mode polimórfico (`standalone | embed`) que oculte chrome (header,
  breadcrumb) y aplique un filtro persistente.
- Un form-embed component que NO incluya el FK al padre (el host lo
  inyecta).
- Dos column factories (con/sin la FK como columna).

Constraints relevantes:

- **Comando `aurora load front module --name=...`** regenera UN módulo a
  la vez, no el proyecto entero. Esto descartó la opción de detección
  automática (B en la exploración) — el orden de regeneración rompía la
  consistencia. Por eso el flag opt-in explícito (`embedSupport`) en el
  child YAML.
- **Dos modules en producción tras SPEC-14** (`tag`, `account`). Cero
  YAMLs declaran `embedSupport: true` HOY → SPEC-15 es 100% additive
  hasta que el dev declare el flag. Cero regresión por defecto.
- **Aurora prefiere widgets tontos**: el "host orquesta, el widget renderiza"
  es invariante. Por eso descartamos un componente runtime genérico
  (D en la exploración) que mezclaría lógica.
- **Reuso máximo del list-component**: el approach C-mixto reusa el
  90% del template del list, evitando duplicar paginación/búsqueda/filtros
  en un componente runtime nuevo.

## Goals / Non-Goals

**Goals:**

- Cerrar el deferral de `grid-elements-manager` desbloqueándolo del
  contexto de SPEC-10 (nested-writes).
- Reusar `*-list.component.ts.eta` con un modo polimórfico, evitando un
  componente runtime nuevo.
- Form-embed dedicado para el child cuando se usa embedeado (FK al padre
  programática, sin entrar en el FormGroup).
- Activación explícita y fail-fast: el child declara `embedSupport: true`
  o el codegen del padre falla con error claro al referenciarlo.
- Dos column factories cuando `embedSupport: true` (con/sin la FK como
  columna), reflejando la realidad UX de cada contexto.
- Layout flexible vía SPEC-12: el widget va en el tab declarado o inline
  tras el form principal — el dev decide.
- Cero regresión para módulos que no declaran `embedSupport: true`.

**Non-Goals:**

- **Nested-writes en el backend**. Esta SPEC NO los necesita. Cada CRUD
  del child es independiente. SPEC-10 sigue siendo útil para casos
  estrictamente transaccionales pero no aplica aquí.
- **Auto-cascade de generación**: si el dev modifica una relación y no
  regenera el target, el codegen del padre falla con error claro
  (fail-fast). NO regeneramos el target automáticamente — sería
  sorpresa silenciosa.
- **Detección automática de embed-targets** (B en la exploración).
  Descartada por el caso del orden temporal de regeneración.
- **Widget runtime dedicado** (`<aurora-grid-elements-manager>` actual).
  El componente queda huérfano y se borra. El widget se construye
  componiendo `<au-{child}-list mode="embed">` + el partial nuevo.
- **Soporte para parent en `detailMode: dialog`**. Dialog-en-dialog rompe
  UX; warning + skip (coherente con SPEC-12 tabs+dialog).
- **`widget.span` aplicable al widget**: el widget es una sección
  full-width, no un field con span configurable. `widget.span` se ignora
  con warning.
- **Múltiples modos embed** (popover, drawer, etc). Solo uno: dialog
  embedded en una `<section hlmCard>`.
- **Soporte para N:N como grid-elements-manager**. N:N se cubre con
  `multiple-select` / `grid-select-multiple-elements` ya existentes.
  `grid-elements-manager` es para 1:N donde el child tiene FK directa al
  padre.

## Decisions

### Decision 1 — `front.embedSupport: true` en el child YAML (no detección automática)

**Choice:** activación explícita en el child YAML mediante
`front.embedSupport: true`.

**Alternatives considered (en exploración):**

- *B — detección automática*: el codegen escanea TODO el proyecto y
  marca como embed-target cualquier módulo referenciado por algún
  `widget.type: grid-elements-manager`. Cero declaración manual.
- *D — híbrido B + opt-out*: detección automática, con flag opcional
  para opt-out.
- *C — declarar en el padre con `embedComponent: <name>`*: el padre
  dicta el embed. Multiplica config para el caso del 99%.

**Why explícita:** el comando `aurora load front module --name=X`
regenera un solo módulo. Si el dev añade un widget en un padre y
regenera SOLO ese padre, B/D requieren regen del child para que el
embed aparezca — fácil olvido. Con explícita, el child YA declaró
`embedSupport: true` antes (o se detecta el desfase con error
fail-fast). El "olvido" tiene una sola dirección y se detecta al primer
regen del padre.

### Decision 2 — Approach C-mixto (1 list polimórfico + 2 forms + 2 columns configs)

**Choice:** el list-component es polimórfico vía un input `mode`. El
form se separa en dos archivos (`*-form.component.ts` standalone y
`*-form-embed.component.ts` embed). Las columnas se separan en dos
factories en el mismo `*.columns.ts`.

**Alternatives considered (en exploración):**

- *C1 — todo polimórfico*: un solo form con `lockedFields`
  como input que oculta condicionalmente fields. Cero archivos
  nuevos, pero el form crece con conditionals y la preservation
  region (`AURORA:FORM-FIELDS`) se comparte entre standalone y
  embed.
- *C2 — todo separado*: dos lists + dos forms + dos columns. Mucha
  duplicación.
- *D — componente runtime genérico*: rompe "widgets tontos".

**Why C-mixto:**

1. **Preservation regions independientes**. El dev customiza el form
   embed sin contaminar el standalone (y al revés). En Aurora, donde el
   codegen es maintenance channel, aislar las customizations es crítico.
2. **Las columnas SÍ son materialmente distintas**: standalone muestra
   el FK al padre como columna (relevante porque cada child puede ser de
   cualquier padre); embed la oculta (todos los rows comparten el mismo
   padre, columna redundante).
3. **El form embed termina realmente distinto** (sin imports de
   `<rel>Options` para el FK del padre, sin validator, sin select). Los
   conditionals de C1 oscurecerían el archivo standalone.
4. **El list-component SÍ es 90% igual** entre modos — el polimorfismo
   funciona bien ahí (chrome ON/OFF, parentFilter ON/OFF). No justifica
   dos archivos.

### Decision 3 — Resolución cruzada de schemas via child YAML

**Choice:** cuando el codegen del padre emite el partial, carga el YAML
del child y busca la propiedad cuyo `relationship.modulePath` apunta al
padre y `relationship.type === 'many-to-one'`. El nombre de esa
propiedad es la FK.

**Alternatives considered:**

- *Declarar la FK en el padre*: `widget.type: grid-elements-manager`
  + `widget.fkField: 'boundedContextId'`. Más explícito pero
  duplica info que YA está en el child YAML.
- *Convención por nombre*: la FK es siempre `<parentSingular>Id`. Frágil,
  rompe ante cualquier excepción.

**Why cross-schema:** el child YAML ya declara la relación con su tipo y
modulePath. Es la verdad canónica. El padre no debe duplicarla.

### Decision 4 — Visibilidad condicional `mode === 'edit'`

**Choice:** el widget SOLO se renderiza cuando el padre está en mode
`edit` (`@if (mode() === 'edit')`). En mode `new`, el widget está
ausente.

**Alternatives considered:**

- *Renderizar siempre, deshabilitado en new*: el user ve la sección con
  un mensaje "guarda el padre para gestionar hijos". UX más rica pero
  más markup.
- *Renderizar siempre, vacío en new*: confunde al user (¿por qué está
  vacío si acabo de crear cosas?).

**Why solo edit:** alineado con el modelo del user. En new no hay con
qué asociar (el padre no tiene id). Mostrar el widget vacío genera
confusión. Si emerge necesidad de "preview de futuros hijos" en new,
sub-feature.

### Decision 5 — FK al padre programática en el form-embed (no FormControl)

**Choice:** el `signalForm` del form-embed NO incluye un control para la
FK al padre. La FK se inyecta en el payload del `save` event:

```typescript
this.save.emit({ ...this.signalForm.value, [fkField]: this.parentValue() } as T);
```

**Alternatives considered:**

- *FK como FormControl con `disabled: true`*: el control existe en el
  FormGroup pero el user no puede editarlo. Más cerca del form
  standalone pero `disabled` controls tienen comportamiento sutil con
  `markAllAsTouched`, validators, etc.
- *FK como FormControl normal pre-rellenado y oculto via CSS*: el
  control existe y es editable programáticamente. El user no lo ve. Pero
  el control sigue ocupando "slot" en el FormGroup, validators aplican,
  etc.
- *`lockedFields: input<...>` (la idea de C1)*: pasar un mapa de fields
  con valores inmutables. El form los pre-llena y oculta. Más genérico
  pero más complejo.

**Why programática:** el form-embed nunca necesita renderizar ese
campo. Mantenerlo fuera del FormGroup simplifica: sin validators
fantasma, sin imports de `<rel>Options`, sin riesgo de que el user lo
edite por accidente. La inyección al `submit` es de una sola línea y
queda explícita.

### Decision 6 — Layout via SPEC-12 (`widget.tab`) o inline

**Choice:** el widget respeta `widget.tab` si declarado (va en ese tab,
junto con cualquier otro field). Si no, se renderiza inline tras el card
del form principal del padre.

**Alternatives considered:**

- *Forzar siempre como sección separada (debajo del form)*: predecible
  pero pierde flexibilidad.
- *Forzar siempre dentro de la misma card del form*: el screenshot
  legacy muestra esto, pero limita opciones de organización para
  módulos con muchos widgets.
- *Sub-clase de tabs específica para widgets*: complejidad innecesaria.

**Why via SPEC-12:** ya tenemos un sistema de tabs declarativo. El
widget se declara como un property del padre (con `relationship`,
`widget`, etc), así que naturalmente puede llevar `widget.tab` y
`widget.detailSort`. Reusar este sistema en lugar de inventar uno nuevo.

### Decision 7 — Fail-fast cuando el target no tiene `embedSupport`

**Choice:** si el padre declara `widget.type: grid-elements-manager`
apuntando a un target sin `front.embedSupport: true`, el regen del
padre falla con error explícito (no warning, no auto-cascade).

**Alternatives considered:**

- *Warning + skip (como tabs+dialog en SPEC-12)*: silencioso, el dev
  podría no notarlo.
- *Auto-cascade del codegen*: regenera el target si no tiene los
  artefactos embed. Sorpresa: el comando "load module X" regenera
  módulo Y sin pedirlo.

**Why fail-fast:** la condición es DETERMINISTA y reparable. El error
es información perfecta: el dev lee, añade el flag al child YAML,
regenera el child, después regenera el padre. Las opciones blandas
(warning, auto-cascade) ocultan la causa raíz.

### Decision 8 — Borrar el componente runtime `<aurora-grid-elements-manager>` actual

**Choice:** eliminar
`aurora-catalyst/frontend/src/@aurora/components/grid-elements-manager/`
(5 archivos huérfanos: component, actions-cell, spec, stories, index).

**Alternatives considered:**

- *Mantener como fallback*: por si alguien quiere usarlo sin embed.
  Pero ¿quién? El widget se usa solo via el codegen.
- *Mantener temporalmente con un deprecation note*: extra clutter.

**Why borrar:** es el opuesto del modelo aprobado (componente con su
propio dialog, su propia tabla, etc). Todo lo que hace lo cubre el
list-component. Mantenerlo es deuda muerta.

## Risks / Trade-offs

- **Olvido del flag**: el dev añade `widget.type: grid-elements-manager`
  al padre, regenera, falla. Tiene que ir al child YAML, añadir
  `embedSupport: true`, regenerar el child, regenerar el padre. Dos
  regeneraciones extra por una operación. **Mitigación**: el error de
  codegen incluye el comando exacto a ejecutar para corregir.
- **Divergencia entre form standalone y form-embed**: el dev modifica un
  field en el aggregate (ej. añade `description` a Permission). Hay que
  regenerar AMBOS forms. Si el dev solo regenera uno (ej. el embed), el
  standalone queda desincronizado. **Mitigación**: el codegen procesa
  AMBOS templates en un único regen del módulo (cuando `embedSupport:
  true`). El dev no puede regenerar uno sin el otro — son consecuencia
  del mismo comando `aurora load front module --name=iam/permission`.
- **Las preservation regions del form se duplican**: si el dev customiza
  algo del form standalone, NO se propaga al form-embed (y al revés).
  Esto es feature, no bug — los modos pueden customizarse
  independientemente. Pero si hay customización común a ambos, hay que
  copiarla manualmente. **Mitigación**: documentar como práctica:
  customizations comunes van al aggregate type / a un service /
  composable; las customizations form-specific quedan en su region.
- **Polimorfismo del list aumenta los conditionals**: el template del
  list-component gana `@if (mode() === 'standalone') { ... }` para
  header, breadcrumb, +New, etc. Más superficie. **Mitigación**: los
  conditionals son sobre chrome (no lógica de negocio). El núcleo (tabla,
  paginación, filtros) es idéntico. Tests cubren ambos modos.
- **`widget.span` ignorado**: el dev declara `widget.span: 6` en el
  property con grid-elements-manager y el widget se renderiza
  full-width. Sorpresa. **Mitigación**: warning explícito en codegen
  cuando se detecta esta combinación.
- **Dialog-in-dialog rejection**: el padre con `detailMode: dialog` no
  puede tener este widget. Para casos raros donde alguien quiera ese
  flujo, no hay solución directa. **Mitigación**: documentar la
  limitación en el archivo del SPEC. Si emerge necesidad real, sub-SPEC
  con drawer en lugar de dialog.

## Migration Plan

Esta SPEC es 100% additive por defecto. No requiere migración de YAMLs
existentes:

1. **Implementación phase** (`/opsx:apply spec-15-grid-elements-manager-widget`):
   - Extender el modelo (`front.embedSupport?: boolean`).
   - Añadir helper de resolución cruzada en `schema-loader.ts` o nuevo
     `cross-schema-resolver.ts`.
   - Añadir validación fail-fast en `front.handler.ts`.
   - Reescribir el partial: borrar el legacy
     `grid-elements-manager-web-component.eta` y crear el nuevo
     `grid-elements-manager.eta` con el output Spartan.
   - Quitar el skip+warning en `form-body.eta` y mover el dispatch al
     detail shell.
   - Modificar el detail shell template para incluir el partial en
     `mode === 'edit'`.
   - Extender el list-component template con mode polimórfico (gated
     por `embedSupport: true`).
   - Crear el form-embed template (gated por `embedSupport: true`).
   - Extender el columns template con dos factories (gated por
     `embedSupport: true`).
   - Actualizar el JSON schema (`aurora-1.4.json`).
   - Borrar el componente runtime de aurora-catalyst.

2. **Validación phase**:
   - Tests unitarios del helper de resolución cruzada.
   - Tests del fail-fast cuando el target no tiene `embedSupport`.
   - Smoke: regenerar `tag` y `account` (sin `embedSupport`) — confirmar
     output IDÉNTICO al pre-SPEC-15.
   - Smoke: añadir `embedSupport: true` a `permission`, regenerar.
     Confirmar que aparecen los 3 archivos (form, form-embed, list
     polimórfico) + 2 columns factories.
   - Smoke: añadir `widget.type: grid-elements-manager` al
     `bounded-context.permissions`, regenerar. Confirmar que el detail
     shell del BC en mode edit muestra `<au-permission-list mode="embed">`.
   - Smoke en navegador: crear un BC, editar, ver el widget, crear un
     permission desde el dialog del widget.

3. **Rollback**: revertir el change set. Los YAMLs con
   `embedSupport: true` quedan declarando una flag que el codegen ignora
   (zero impact). El componente runtime borrado tendría que recuperarse
   del git history si alguien lo necesita. SPEC-10 vuelve a ser potencial
   blocker (no real porque ya no usamos el partial Material).

4. **Schema update (`aurora-json-schema`)**: parallel PR con
   `embedSupport` añadido al `front` definition. Sin esto, los YAMLs
   declarando el flag pasan validación (la prop es desconocida pero no
   prohibida — depende del `additionalProperties` setting del schema).

## Open Questions

- **¿Qué key i18n usa el card del widget en el detail shell?**
  Propuesta: `<bcKebab>.<childModKebab>.<ChildAggregatePluralPascal>` —
  ej. `iam.permission.IamPermissions`. Esta key probablemente ya existe
  (la usa la página standalone del child). Reusarla. **Confirmar al
  apply** que efectivamente está disponible.
- **¿La validación cross-YAML carga TODOS los YAMLs del proyecto en cada
  regen?** Si no, ¿cómo detectamos que el child tiene
  `embedSupport: true`? Propuesta: cargar solo el YAML del target
  específico cuando se procesa el padre con grid-elements-manager. Coste
  marginal (un parse extra por widget). **Confirmar al apply** que el
  schema-loader soporta carga puntual.
- **¿`widget.detailSort` aplica al widget o solo a fields del FormGroup?**
  Si el widget va inline (sin tab), ¿se ordena entre los fields del form?
  Propuesta: SÍ, el widget se trata como "logical field" para fines de
  orden. El dispatch en el detail shell respeta el orden. **Refinar al
  apply** si emerge ambigüedad.
- **¿Test del fail-fast en el codegen del padre cuando el target no
  tiene `embedSupport`?** Necesita un fixture con DOS YAMLs (parent +
  child sin flag). Plan: usar fixtures en `test/fixtures/` y un setup
  que invoca el codegen. **Refinar al apply** la mecánica.
