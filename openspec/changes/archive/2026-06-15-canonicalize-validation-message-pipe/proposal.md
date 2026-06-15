# Proposal: canonicalize-validation-message-pipe

## Why

El proyecto está migrando los formularios de Angular Reactive Forms clásicos a
Signal Forms (Angular 22). Hoy conviven DOS pipes de mensajes de validación en
`@aurora/pipes/`:

- **clásico** — `validation-message.pipe.ts`, clase `ValidationMessagePipe`,
  selector `validationMessage`, consume `ValidationErrors` de Reactive Forms.
- **signal** — `signal-validation-message.pipe.ts`, clase
  `SignalValidationMessagePipe`, selector `signalValidationMessage`, consume el
  `ValidationError` de `@angular/forms/signals`.

El pipe signal es el que el codegen actual emite en todos los formularios nuevos
(Signal Forms es el estándar de facto del generador), pero el NOMBRE canónico —
fichero `validation-message.pipe.ts` y clase `ValidationMessagePipe` — lo sigue
ocupando el pipe clásico, que es el legado. Esto invierte la convención: el
artefacto canónico debería ser el que el equipo usa por defecto, no el que está
en vías de retirada.

Además hay un **bug latente (drift) en el lado CLI** que esta propuesta corrige:

- El **scaffold** (`catalyst init`, ficheros `.ts` planos en
  `src/templates/frontend/application/src/@aurora/pipes/`) trae HOY **solo** el
  pipe clásico (`validation-message.pipe.ts`) más `to-options.pipe.ts` y el
  `index.ts`. **NO existe el pipe signal en el scaffold.**
- El **codegen** (`.eta`, regenera en cada `catalyst generate`) emite
  formularios que importan `SignalValidationMessagePipe` desde `@aurora` cuando
  el módulo tiene algún campo no booleano (`hasNonBooleanField`).

Consecuencia: un proyecto recién creado (`catalyst init` seguido de
`catalyst generate`) tendría el **build roto** — el formulario importa
`SignalValidationMessagePipe` de `@aurora`, pero el barrel del `@aurora` recién
scaffoldeado no exporta ese símbolo porque el pipe signal nunca se incluyó en el
scaffold.

Esta es la **Fase 1** de un cambio de framework cross-repo. Esta propuesta cubre
**solo el lado CLI**. El espejo en el frontend (`aurora-catalyst`) se aborda en
un change separado.

## What Changes

### Estrategia: canonicalizar nombres ya (Fase 1), diferir selector y borrado (Fase 2)

Se renombran **FICHERO + CLASE** ahora. Los **SELECTORES** (`@Pipe({ name })`)
NO se tocan en esta fase (ver `## Out of Scope` y `design.md`).

- **RENAMED (scaffold)** — el pipe clásico
  `src/templates/frontend/application/src/@aurora/pipes/validation-message.pipe.ts`
  pasa a `validation-message-legacy.pipe.ts`; la clase `ValidationMessagePipe`
  pasa a `ValidationMessageLegacyPipe`. Su selector `@Pipe({ name:
  'validationMessage' })` se MANTIENE (Fase 2).
- **ADDED (scaffold)** — se AÑADE el fichero canónico
  `src/templates/frontend/application/src/@aurora/pipes/validation-message.pipe.ts`
  con el pipe signal: clase `ValidationMessagePipe`, selector
  `@Pipe({ name: 'signalValidationMessage' })` (selector SIN cambios, Fase 2).
  Este fichero canónico **ALOJA el motor compartido** (ver siguiente punto). Es
  el equivalente, ya renombrado, del actual
  `aurora-catalyst/frontend/src/@aurora/pipes/signal-validation-message.pipe.ts`.
- **MOVED (motor compartido)** — el `InjectionToken VALIDATION_MESSAGE_RULES`,
  `DEFAULT_VALIDATION_RULES`, `provideValidationMessages()` y los tipos
  `ValidationMessageRule` / `ValidationMessageRules` se mueven del fichero
  clásico (hoy legacy) al fichero canónico (signal). El legacy pasa a
  IMPORTAR el motor desde el canónico. Motivo: el día que se borre el legacy
  (Fase 2) el motor debe seguir vivo en el canónico, sin migración adicional.
  El `DEFAULT_VALIDATION_RULES` que se mueve es la versión EXTENDIDA que cubre
  AMBOS sistemas de validación (claves clásicas `minlength`/`maxlength` y claves
  Signal Forms `minLength`/`maxLength`), tal como ya existe en el frontend — NO
  la versión recortada que hoy trae el scaffold.
- **MODIFIED (scaffold barrel)** — `index.ts` exporta los tres pipes:
  `validation-message.pipe` (canónico/signal), `validation-message-legacy.pipe`
  (clásico) y `to-options.pipe`.
- **MODIFIED (15 formularios scaffold)** — los 15
  `*-form*.component.ts` bajo `src/templates/frontend/packages/<bc>/` que hoy
  importan `ValidationMessagePipe` cambian su import a
  `ValidationMessageLegacyPipe` y la entrada del array `imports` del
  `@Component`. Su template sigue usando el selector `validationMessage`, que
  ahora lo provee la clase legacy: SIN este cambio de import, el template se
  quedaría sin pipe (la clase del selector `validationMessage` ya no se importa)
  y el build rompería.
- **MODIFIED (2 templates codegen `.eta`)** — en
  `__module_name__-form.component.ts.eta` y
  `__module_name__-form-embed.component.ts.eta` se cambia el símbolo
  `'SignalValidationMessagePipe'` por `'ValidationMessagePipe'` en los dos
  arrays (`auroraImports` y `componentImports`). Nada más cambia en esos
  templates.
- **UNCHANGED (codegen `field-errors.eta`)** — el selector
  `signalValidationMessage` que emite el partial NO se toca (Fase 2). La clase
  canónica conserva ese selector, así que el binding `| signalValidationMessage`
  del template sigue resolviendo sin cambios.

## Capabilities

### New Capabilities

(ninguna — no se añade una capability nueva del generador. El cambio es un
rename + un fix de drift del scaffold; las reglas de emisión siguen bajo
`frontend-module-generator`.)

### Modified Capabilities

- `frontend-module-generator`: se AÑADE un requisito que fija el contrato de
  importación del pipe canónico de validación: (1) el scaffold `@aurora/pipes/`
  DEBE proveer la clase canónica `ValidationMessagePipe` (Signal Forms) que
  aloja el motor compartido, más la clase `ValidationMessageLegacyPipe`
  (Reactive Forms) que importa el motor del canónico; (2) los formularios
  emitidos por el codegen importan `ValidationMessagePipe` desde `@aurora`
  (NO `SignalValidationMessagePipe`) cuando tienen algún campo no booleano.
  Esto cierra el drift scaffold↔codegen: lo que el codegen importa coincide con
  lo que el scaffold exporta.

## Impact

**Superficie scaffold afectada** (`.ts` plano, solo `catalyst init`):

- `src/templates/frontend/application/src/@aurora/pipes/validation-message.pipe.ts`
  — renombrado a `validation-message-legacy.pipe.ts` (clase
  `ValidationMessageLegacyPipe`); deja de declarar el motor (lo importa del
  canónico).
- `src/templates/frontend/application/src/@aurora/pipes/validation-message.pipe.ts`
  — NUEVO fichero canónico (pipe signal + motor compartido).
- `src/templates/frontend/application/src/@aurora/pipes/index.ts` — añade el
  export del fichero legacy.
- 15 formularios bajo `src/templates/frontend/packages/{hub,iam,o-auth}/.../features/*-form*.component.ts`
  — import + entrada `imports` del `@Component`: `ValidationMessagePipe` →
  `ValidationMessageLegacyPipe`. (Lista completa en `tasks.md`.)

**Superficie codegen afectada** (`.eta`, regenera en cada `generate`):

- `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta`
  — línea ~177 (`auroraImports.push`) y ~237 (`componentImports.push`):
  `'SignalValidationMessagePipe'` → `'ValidationMessagePipe'`.
- `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form-embed.component.ts.eta`
  — línea ~182 y ~240: mismo cambio.
- `src/templates/codegen/partials/form/field-errors.eta` — NO se toca (selector
  `signalValidationMessage` intacto, Fase 2).

**Spec afectada:**

- `openspec/specs/frontend-module-generator/spec.md` — un requisito AÑADIDO
  (contrato de importación del pipe canónico de validación). El spec actual NO
  nombra `SignalValidationMessagePipe` ni `validationMessage` en ningún
  requisito, así que no hay requisito previo que renombrar; se añade uno que fija
  el contrato y formaliza el fix del drift.

**Tests afectados:**

- Los tests de render del codegen (`test/codegen/frontend/*`, Mocha + Chai) que
  asserten la presencia de `SignalValidationMessagePipe` en los imports del
  formulario emitido deben pasar a esperar `ValidationMessagePipe`. La fase de
  apply los identifica con `rg "SignalValidationMessagePipe" test/` y los
  actualiza en rojo→verde (ver `tasks.md`).
- El scaffold NO trae hoy un `.spec.ts` de validation-message (solo
  `to-options.pipe.spec.ts`). Si la fase de apply decide portar los specs del
  frontend (canónico + legacy) al scaffold, es una decisión de apply, no un
  requisito de este change. Documentado para que apply no asuma specs que no
  existen.

**Efecto en consumidores (regeneración en el repo solución):**

- Tras adoptar este change y aplicar `pnpm build`, regenerar cualquier módulo
  con formulario reescribe el import del pipe (`SignalValidationMessagePipe` →
  `ValidationMessagePipe`) como propuesta `.origin`. Resolución esperada:
  `catalyst origin accept` por fichero. NINGÚN selector cambia → ninguna
  plantilla cambia de comportamiento; el diff es puramente de nombres de
  símbolo.

## Coordination constraint (CRÍTICO)

Este change y su espejo en el frontend (`aurora-catalyst`:
`@aurora/pipes` + ~16 formularios) **DEBEN aplicarse JUNTOS, sin ejecutar
`catalyst generate` entre medias.**

Motivo: el codegen y el barrel `@aurora` están acoplados por el nombre del
símbolo importado.

- Si el codegen ya emite `ValidationMessagePipe` (este change aplicado) pero
  `@aurora` del frontend todavía exporta `SignalValidationMessagePipe` (espejo
  sin aplicar), una regeneración intermedia produce formularios que importan un
  símbolo inexistente → **build roto**.
- El caso inverso (frontend renombrado, codegen aún emitiendo el nombre viejo)
  rompe igual.

Por tanto: aplicar AMBOS changes, NO regenerar hasta que ambos estén en su sitio,
y solo entonces regenerar + reconciliar `.origin`.

## Out of Scope — Fase 2 (trabajo futuro)

Lo siguiente queda EXPLÍCITAMENTE fuera de esta propuesta y se difiere a una
Fase 2 posterior, gated por el fin de la migración SignalForms:

- **Swap del selector.** Hoy el pipe canónico conserva el selector
  `signalValidationMessage` y el legacy conserva `validationMessage`. La Fase 2
  hará que el canónico tome el selector `validationMessage` y el legacy (si
  sobrevive transitoriamente) tome otro. Diferido porque cambiar el selector
  ahora colisionaría: ambos no pueden declarar `validationMessage` a la vez, y
  cambiarlo obligaría a tocar todos los templates (scaffold + `field-errors.eta`)
  ANTES de que la migración SignalForms haya retirado el uso clásico.
- **Borrado del pipe legacy.** `validation-message-legacy.pipe.ts` y su clase
  `ValidationMessageLegacyPipe` no se eliminan en esta fase. Se eliminan en
  Fase 2, cuando ningún formulario consuma ya Reactive Forms y el selector
  `validationMessage` haya quedado libre para el canónico.

El motor compartido se mueve YA al canónico (no es Fase 2) precisamente para que
el borrado del legacy en Fase 2 sea un borrado limpio, sin migración de motor.

## Dependencies / sequencing

- DEPENDE de que el espejo del frontend exista y se aplique en el mismo lote
  (ver `## Coordination constraint`). Este change NO toca el repo
  `aurora-catalyst` (frontend); ese tiene su propio change.
- DISJUNTO de `form-model-linked-signal` (modelo `linkedSignal`): aquel toca la
  declaración del modelo y los imports de `@angular/core`; este toca el nombre
  del pipe de validación en `@aurora`. Sin solape de líneas.
