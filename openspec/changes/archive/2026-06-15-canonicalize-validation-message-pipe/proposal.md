# Proposal: canonicalize-validation-message-pipe (frontend)

## Why

El proyecto está migrando los formularios de Angular Reactive Forms clásicos a
Signal Forms (Angular 22). Hoy conviven DOS pipes de mensajes de validación en
`frontend/src/@aurora/pipes/` (ficheros HAND-WRITTEN, NO generados — editables
directamente):

- **clásico** — `validation-message.pipe.ts`, clase `ValidationMessagePipe`,
  selector `@Pipe({ name: 'validationMessage' })`, consume `ValidationErrors` de
  Reactive Forms. Este fichero ALOJA HOY el motor compartido (token, defaults,
  provider, tipos).
- **signal** — `signal-validation-message.pipe.ts`, clase
  `SignalValidationMessagePipe`, selector `@Pipe({ name: 'signalValidationMessage' })`,
  consume el `ValidationError` de `@angular/forms/signals`. Este fichero IMPORTA
  el motor del clásico (`import { VALIDATION_MESSAGE_RULES } from './validation-message.pipe'`).

El pipe signal es el que el codegen emite en todos los formularios nuevos
(Signal Forms es el estándar de facto del generador), pero el NOMBRE canónico —
fichero `validation-message.pipe.ts` y clase `ValidationMessagePipe` — lo sigue
ocupando el pipe clásico, que es el legado. Esto invierte la convención: el
artefacto canónico debería ser el que el equipo usa por defecto, no el que está
en vías de retirada.

Esta propuesta es el **ESPEJO en el frontend** de la Fase 1 del change hermano
del CLI (`aurora-catalyst-cli`:
`openspec/changes/canonicalize-validation-message-pipe/`). El CLI canonicaliza el
scaffold y el codegen; este change canonicaliza la `@aurora/pipes/` real que
consumen los formularios ya emitidos. Ambos comparten la misma estrategia, la
misma restricción de coordinación y el mismo diferimiento de selector a una
Fase 2.

## What Changes

### Estrategia: canonicalizar nombres ya (Fase 1), diferir selector y borrado (Fase 2)

Se renombran **FICHERO + CLASE** ahora. Los **SELECTORES** (`@Pipe({ name })`)
NO se tocan en esta fase (ver `## Out of Scope` y `design.md`).

- **RENAMED (canónico)** — el pipe signal
  `frontend/src/@aurora/pipes/signal-validation-message.pipe.ts` pasa a
  `validation-message.pipe.ts`; la clase `SignalValidationMessagePipe` pasa a
  `ValidationMessagePipe`. Su selector `@Pipe({ name: 'signalValidationMessage' })`
  se MANTIENE (Fase 2). Este fichero pasa a ALOJAR el motor compartido (ver
  punto MOVED).
- **RENAMED (legacy)** — el pipe clásico
  `frontend/src/@aurora/pipes/validation-message.pipe.ts` pasa a
  `validation-message-legacy.pipe.ts`; la clase `ValidationMessagePipe` pasa a
  `ValidationMessageLegacyPipe`. Su selector `@Pipe({ name: 'validationMessage' })`
  se MANTIENE (Fase 2). Deja de declarar el motor y lo IMPORTA del canónico.
- **MOVED (motor compartido)** — el `InjectionToken VALIDATION_MESSAGE_RULES`,
  `DEFAULT_VALIDATION_RULES` (la versión EXTENDIDA que ya vive en este fichero,
  cubre claves clásicas `minlength`/`maxlength` Y claves Signal Forms
  `minLength`/`maxLength`), `provideValidationMessages()` y los tipos
  `ValidationMessageRule` / `ValidationMessageRules` se mueven del fichero
  clásico (hoy → legacy) al fichero canónico (signal). Hoy el motor vive en el
  clásico y el signal lo importa; tras este change vive en el canónico y el
  legacy lo importa. Motivo: el día que se borre el legacy (Fase 2) el motor
  debe seguir vivo en el canónico, sin migración adicional.
- **MODIFIED (specs)** — `signal-validation-message.pipe.spec.ts` →
  `validation-message.pipe.spec.ts` (import → `ValidationMessagePipe`);
  `validation-message.pipe.spec.ts` → `validation-message-legacy.pipe.spec.ts`
  (import → `ValidationMessageLegacyPipe`). Ajustar imports relativos. Los specs
  prueban comportamiento que NO cambia (mismo motor, mismas reglas); solo cambia
  el nombre de la clase bajo prueba y la ruta del fichero importado.
- **MODIFIED (barrel `@aurora/pipes/index.ts`)** — actualizar las dos rutas
  `export *`: `./signal-validation-message.pipe` → `./validation-message.pipe`,
  y `./validation-message.pipe` → `./validation-message-legacy.pipe`.
- **MODIFIED (6 formularios signal)** — los formularios que importan
  `SignalValidationMessagePipe` desde `@aurora` cambian su import y la entrada
  del array `imports` del `@Component` a `ValidationMessagePipe`. (Lista completa
  en `tasks.md`.)
- **MODIFIED (9 formularios clásicos)** — los formularios que importan el
  clásico `ValidationMessagePipe` desde `@aurora` cambian su import y la entrada
  del array `imports` del `@Component` a `ValidationMessageLegacyPipe`. (Lista
  completa en `tasks.md`.)
- **UNCHANGED (templates de formulario)** — NINGÚN selector cambia, así que
  NINGUNA plantilla cambia de comportamiento. Los bindings `| validationMessage`
  (clásicos) y `| signalValidationMessage` (signal) siguen resolviendo contra la
  misma clase (ahora renombrada), porque Angular resuelve un pipe por su
  SELECTOR, no por el nombre de su clase TypeScript.

## Capabilities

### New Capabilities

(ninguna)

### Modified Capabilities

(ninguna — ver `## Spec delta` abajo. No existe ninguna spec viva en
`openspec/specs/` que nombre estos pipes, sus selectores ni su contrato de
runtime; este change es un rename puro de símbolos de runtime, no un requisito
nuevo del frontend.)

## Spec delta

**No hay spec delta.** Verificado: `rg -ln "SignalValidationMessagePipe|ValidationMessagePipe|validationMessage|signalValidationMessage|validation-message" openspec/specs/` no devuelve NINGUNA coincidencia. Ninguna capability viva del
frontend gobierna estos pipes; son infraestructura de runtime de `@aurora/pipes/`
(ficheros hand-written), no un comportamiento especificado.

Quien fija el CONTRATO de este rename (qué clase es canónica, qué selector
conserva cada una, dónde vive el motor, qué importa el formulario emitido) es el
change hermano del CLI, vía un requisito AÑADIDO a su capability
`frontend-module-generator` (el generador es quien tiene el contrato de emisión).
Inventar aquí una capability nueva solo para describir un rename de runtime sería
ruido: violaría la regla de no crear specs sin una capability que las gobierne.
Por tanto este change entrega proposal + design + tasks, SIN `specs/`.

## Impact

**Superficie `@aurora/pipes/` afectada** (`.ts` hand-written, NO generado):

- `frontend/src/@aurora/pipes/signal-validation-message.pipe.ts` — RENAMED a
  `validation-message.pipe.ts` (clase `SignalValidationMessagePipe` →
  `ValidationMessagePipe`); pasa a ALOJAR el motor compartido.
- `frontend/src/@aurora/pipes/validation-message.pipe.ts` — RENAMED a
  `validation-message-legacy.pipe.ts` (clase `ValidationMessagePipe` →
  `ValidationMessageLegacyPipe`); deja de declarar el motor, lo IMPORTA del
  canónico (`import { VALIDATION_MESSAGE_RULES } from './validation-message.pipe'`).
- `frontend/src/@aurora/pipes/signal-validation-message.pipe.spec.ts` — RENAMED a
  `validation-message.pipe.spec.ts` (import → `ValidationMessagePipe`).
- `frontend/src/@aurora/pipes/validation-message.pipe.spec.ts` — RENAMED a
  `validation-message-legacy.pipe.spec.ts` (import → `ValidationMessageLegacyPipe`).
- `frontend/src/@aurora/pipes/index.ts` — dos rutas `export *` actualizadas.

**Superficie de formularios afectada** (`*-form*.component.ts` con cabecera
`@aurora-catalyst-generated`, bajo `frontend/src/app/domains/admin/bounded-contexts/`):

- 6 formularios signal: import + `imports[]` `SignalValidationMessagePipe` →
  `ValidationMessagePipe`.
- 9 formularios clásicos: import + `imports[]` `ValidationMessagePipe` →
  `ValidationMessageLegacyPipe`.
- (Lista nominal completa de los 15 en `tasks.md`.)

**`aurora.provider.ts`:**

- `frontend/src/app/aurora.provider.ts` importa `provideValidationMessages`
  desde el barrel raíz `@aurora` (línea 19) y lo invoca (línea 55). Como el
  motor solo se MUEVE entre ficheros DENTRO del paquete `@aurora/pipes/` y el
  barrel sigue reexportando el mismo símbolo, este consumo NO se rompe — el
  símbolo `provideValidationMessages` sigue exportado por `@aurora`. NO requiere
  cambios. Verificación obligatoria en `tasks.md`.

**Consumidores vía barrel raíz `@aurora`:**

- TODOS los consumidores importan desde `@aurora` (barrel raíz, que hace
  `export * from './pipes'`). Verificado: NADIE usa la ruta profunda
  `@aurora/pipes/...`. El rename de FICHERO es por tanto invisible a los
  consumidores; solo importan el cambio de NOMBRE DE CLASE
  (`SignalValidationMessagePipe` → `ValidationMessagePipe`,
  `ValidationMessagePipe` → `ValidationMessageLegacyPipe`).

**Editar los generados a mano es correcto aquí.** Los 15 formularios llevan la
cabecera `@aurora-catalyst-generated`, pero en esta Fase 1 se editan a mano —
SIN regenerar — solo el import y la entrada de `imports[]`. NO se crea ningún
módulo paralelo (antipatrón shadow-module). La reconciliación `.origin` maneja la
próxima regeneración: una vez aplicados AMBOS changes (este + el del CLI),
regenerar emite el nombre canónico y `catalyst origin diff` mostrará SOLO el
cambio de nombre del import, que se acepta por fichero. Regenerar AHORA (con solo
uno de los dos changes aplicado, o sin el CLI) volcaría los clásicos a Signal
Forms — eso es la migración SignalForms, FUERA de alcance de esta fase.

## Coordination constraint (CRÍTICO)

Este change y su espejo en el CLI (`aurora-catalyst-cli`: scaffold de
`@aurora/pipes/` + codegen `.eta` de los formularios) **DEBEN aplicarse JUNTOS,
sin ejecutar `catalyst generate` entre medias.**

Motivo: el codegen del CLI y el barrel `@aurora` del frontend están acoplados por
el NOMBRE del símbolo importado en el formulario emitido.

- Si el codegen del CLI ya emite `ValidationMessagePipe` (su change aplicado)
  pero `@aurora` del frontend todavía exporta `SignalValidationMessagePipe` (este
  espejo sin aplicar), una regeneración intermedia produce formularios que
  importan un símbolo inexistente → **build roto**.
- El caso inverso (frontend renombrado, codegen aún emitiendo el nombre viejo)
  rompe igual: el formulario importaría `SignalValidationMessagePipe`, que
  `@aurora` ya no exporta.

Por tanto: aplicar AMBOS changes, NO regenerar hasta que ambos estén en su sitio,
y solo entonces regenerar + reconciliar `.origin`.

## Out of Scope — Fase 2 (trabajo futuro)

Lo siguiente queda EXPLÍCITAMENTE fuera de esta propuesta y se difiere a una
Fase 2 posterior, gated por el fin de la migración SignalForms:

- **Swap del selector.** Hoy el pipe canónico conserva el selector
  `signalValidationMessage` y el legacy conserva `validationMessage`. La Fase 2
  hará que el canónico tome el selector `validationMessage`. Diferido porque
  cambiar el selector ahora colisionaría: ambos no pueden declarar
  `validationMessage` a la vez, y obligaría a tocar todos los templates de los
  ~9 formularios clásicos ANTES de que la migración SignalForms haya retirado el
  uso clásico.
- **Borrado del pipe legacy.** `validation-message-legacy.pipe.ts` y su clase
  `ValidationMessageLegacyPipe` no se eliminan en esta fase. Se eliminan en
  Fase 2, cuando ningún formulario consuma ya Reactive Forms y el selector
  `validationMessage` haya quedado libre para el canónico.
- **Migración de formularios entre modos** (Reactive ↔ Signal): este change NO
  convierte ningún formulario; solo renombra el símbolo que cada uno ya consume.

El motor compartido se mueve YA al canónico (no es Fase 2) precisamente para que
el borrado del legacy en Fase 2 sea un borrado limpio, sin migración de motor.

## Dependencies / sequencing

- DEPENDE del espejo del CLI (`aurora-catalyst-cli`:
  `openspec/changes/canonicalize-validation-message-pipe/`) y se aplica en el
  mismo lote atómico (ver `## Coordination constraint`). Este change NO toca el
  repo `aurora-catalyst-cli`; aquel tiene su propio change.
- Este change SÍ toca formularios que el CLI también scaffold-ea/codegen-ea,
  pero en repos distintos: el CLI cambia las PLANTILLAS (scaffold `.ts` + codegen
  `.eta`); este cambia los FICHEROS YA EMITIDOS en el repo solución más la
  `@aurora/pipes/` hand-written. Ningún solape de fichero entre repos.
