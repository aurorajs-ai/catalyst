# Design: canonicalize-validation-message-pipe

## Context

`@aurora/pipes/` aloja los pipes de mensajes de validación. El estado ACTUAL
difiere entre las dos capas del CLI y el frontend que va por delante:

**Scaffold del CLI** (`src/templates/frontend/application/src/@aurora/pipes/`,
`.ts` plano, solo `catalyst init`):

```
index.ts                 → exporta to-options + validation-message
to-options.pipe.ts
validation-message.pipe.ts   ← @Pipe({ name: 'validationMessage' }), clase ValidationMessagePipe
                               (Reactive Forms; aloja el motor: VALIDATION_MESSAGE_RULES,
                                DEFAULT_VALIDATION_RULES recortado, provideValidationMessages,
                                tipos ValidationMessageRule/Rules)
```

NO existe pipe signal en el scaffold.

**Codegen del CLI** (`.eta`, regenera en cada `catalyst generate`):

- `__module_name__-form.component.ts.eta` y
  `__module_name__-form-embed.component.ts.eta` empujan
  `'SignalValidationMessagePipe'` a `auroraImports` (línea ~177 / ~182) y a
  `componentImports` (línea ~237 / ~240) cuando `hasNonBooleanField`.
- `partials/form/field-errors.eta` emite el binding
  `{{ error | signalValidationMessage }}` (selector).

**Frontend `aurora-catalyst`** (va por delante del CLI, es la forma de
referencia):

```
index.ts                          → signal-validation-message + to-options + validation-message
validation-message.pipe.ts        ← @Pipe({ name: 'validationMessage' }), clase ValidationMessagePipe
                                    (Reactive Forms; aloja el motor con DEFAULT_VALIDATION_RULES
                                     EXTENDIDO que cubre claves clásicas Y de Signal Forms)
signal-validation-message.pipe.ts ← @Pipe({ name: 'signalValidationMessage' }), clase
                                     SignalValidationMessagePipe (Signal Forms; importa el motor
                                     desde ./validation-message.pipe)
```

**El drift de build.** El barrel `@aurora/index.ts` del scaffold reexporta
`./pipes`. El codegen emite formularios que importan `SignalValidationMessagePipe`
desde `@aurora`. Pero el scaffold nunca incluyó el pipe signal → un proyecto
`init` + `generate` importa un símbolo que `@aurora` no exporta. Build roto en
cuanto se genera el primer módulo con un campo no booleano. Este change cierra
ese hueco metiendo el pipe canónico (signal) en el scaffold.

**La inversión de nombres.** En el frontend HOY el motor compartido vive en el
fichero/clase `validation-message.pipe.ts` / `ValidationMessagePipe`, que es el
CLÁSICO, y el pipe signal lo importa. La forma canónica objetivo es la inversa:
el fichero/clase canónico debe ser el SIGNAL (el estándar de facto del codegen),
y el clásico pasa a `-legacy`. Por eso el rename arrastra el motor: el canónico
debe quedarse con el motor.

## Goals / Non-Goals

**Goals:**

- Hacer del pipe Signal Forms el ESTÁNDAR canónico: fichero
  `validation-message.pipe.ts`, clase `ValidationMessagePipe`.
- Degradar el pipe Reactive Forms a legado: fichero
  `validation-message-legacy.pipe.ts`, clase `ValidationMessageLegacyPipe`.
- Mover el motor compartido (token, defaults, provider, tipos) al fichero
  canónico; el legacy lo importa de allí.
- Corregir el drift de build del scaffold (meter el pipe canónico en el
  scaffold para que `init` + `generate` compile).
- Alinear el codegen: los formularios importan `ValidationMessagePipe`, no
  `SignalValidationMessagePipe`.
- Mantener TODOS los selectores intactos (Fase 2): cero cambio de comportamiento
  en templates.
- Fijar el contrato en un requisito nuevo de `frontend-module-generator`.

**Non-Goals:**

- Cambiar cualquier `@Pipe({ name })` (selector) — Fase 2.
- Borrar el pipe legacy — Fase 2.
- Tocar el repo `aurora-catalyst` (frontend) — change espejo separado.
- Tocar `field-errors.eta` o cualquier otro partial/template más allá de los dos
  arrays de import en los dos templates de formulario.
- Migrar formularios entre modos (Reactive ↔ Signal): este change NO convierte
  ningún formulario; solo renombra el símbolo que cada uno ya consume.

## Decisions

### D1 — Estrategia A: canonicalizar NOMBRES ya, diferir SELECTOR y borrado

Se elige renombrar fichero + clase en esta Fase 1, y dejar el selector y el
borrado del legacy para Fase 2. Decisión tomada por el usuario; aquí se
documenta el porqué de la separación en dos fases.

| Eje                | Fase 1 (este change)                              | Fase 2 (futuro)                          |
| ------------------ | ------------------------------------------------- | ---------------------------------------- |
| Fichero canónico   | `validation-message.pipe.ts` (= signal)           | —                                        |
| Clase canónica     | `ValidationMessagePipe` (= signal)                | —                                        |
| Fichero legacy     | `validation-message-legacy.pipe.ts`               | ELIMINADO                                |
| Clase legacy       | `ValidationMessageLegacyPipe`                     | ELIMINADA                                |
| Selector canónico  | `signalValidationMessage` (SIN cambios)           | `validationMessage` (swap)               |
| Selector legacy    | `validationMessage` (SIN cambios)                 | N/A (legacy borrado)                     |
| Motor compartido   | MOVIDO al canónico                                | (ya en el canónico, intacto)             |

### D2 — Por qué el SELECTOR se difiere a Fase 2

Dos razones, ambas bloqueantes hoy:

1. **Colisión de selectores.** Un selector de pipe (`@Pipe({ name })`) debe ser
   único dentro del conjunto de pipes importados por un componente. Si el
   canónico tomara `validationMessage` AHORA, y el legacy todavía declara
   `validationMessage`, cualquier componente que importe ambos (transitoriamente,
   durante la migración) tendría dos pipes con el mismo selector → error de
   Angular. Mantener `signalValidationMessage` en el canónico y
   `validationMessage` en el legacy evita la colisión mientras ambos coexisten.

2. **Gating de la migración SignalForms.** El selector `validationMessage` lo
   usan HOY los templates clásicos (los 15 formularios del scaffold y cualquier
   módulo aún en Reactive Forms). Cambiar el selector del canónico a
   `validationMessage` obligaría a reescribir simultáneamente TODOS esos
   templates (scaffold + `field-errors.eta` del codegen) para que apunten al
   nuevo binding. Ese swap masivo solo es seguro cuando la migración SignalForms
   haya retirado el último uso clásico — momento en el que el legacy puede
   borrarse y `validationMessage` queda libre para el canónico. Hacerlo antes
   acopla este rename a la migración entera; separarlo lo desacopla.

En resumen: renombrar fichero+clase es seguro YA (no afecta a ningún binding de
template, que se resuelve por SELECTOR, no por nombre de clase); cambiar el
selector NO lo es hasta Fase 2.

### D3 — El motor compartido se mueve al canónico AHORA

El motor compartido es: `InjectionToken VALIDATION_MESSAGE_RULES`,
`DEFAULT_VALIDATION_RULES`, `provideValidationMessages()`, y los tipos
`ValidationMessageRule` / `ValidationMessageRules`.

Hoy (frontend) vive en el fichero clásico y el signal lo importa. Tras este
change vive en el canónico (signal) y el legacy lo importa:

```ts
// validation-message-legacy.pipe.ts (Reactive Forms, legacy)
import { VALIDATION_MESSAGE_RULES } from './validation-message.pipe';
// ...usa el token; ya no declara el motor.
```

**Por qué mover el motor en Fase 1 y no en Fase 2:** el borrado del legacy
(Fase 2) debe ser un `rm` limpio. Si el motor siguiera en el legacy en Fase 2,
borrar el legacy obligaría a mover el motor EN ESE momento — un cambio extra,
arriesgado, en el momento del borrado. Moviéndolo ahora, Fase 2 es solo
eliminación. El motor queda donde permanecerá para siempre desde el primer día.

**`DEFAULT_VALIDATION_RULES` que se mueve = la versión EXTENDIDA.** El frontend
ya tiene una versión que cubre AMBOS sistemas (claves Reactive `minlength`/
`maxlength` con payload `requiredLength`, y claves Signal `minLength`/`maxLength`
con payload homónimo, además de las compartidas `required`/`min`/`max`/`email`/
`pattern`). El scaffold del CLI hoy trae una versión RECORTADA (solo claves
clásicas). El motor que se aloja en el canónico DEBE ser el EXTENDIDO: tanto el
pipe signal (claves `kind`-cased) como el legacy (claves lowercase) resuelven
contra el mismo token, así que el diccionario debe contener ambas familias de
claves. Tomar la versión recortada dejaría sin traducir los errores Signal Forms.

### D4 — El rename de clase NO rompe ningún template (resolución por selector)

Angular resuelve un pipe en un template por su SELECTOR (`@Pipe({ name })`), no
por el nombre de su clase TypeScript. El nombre de clase solo importa en el
`import` y en el array `imports` del `@Component`. Por eso:

- Renombrar `ValidationMessagePipe` → `ValidationMessageLegacyPipe` (clase
  legacy) obliga a actualizar el `import` y el `imports[]` de los 15 formularios
  scaffold que la consumen, pero NO toca su markup (`| validationMessage` sigue
  resolviendo porque el selector no cambió).
- Añadir la clase canónica `ValidationMessagePipe` (signal) con selector
  `signalValidationMessage` no colisiona con nada: ese selector ya lo emite el
  codegen vía `field-errors.eta`, y ahora el scaffold lo provee.

**Verificación obligatoria de los 15 formularios (citada en el briefing):** si un
formulario dejara de importar la clase del selector `validationMessage` (es
decir, si quitáramos el import sin sustituirlo por `ValidationMessageLegacyPipe`),
su template `| validationMessage` quedaría sin pipe declarado → error de
compilación de plantilla. Por eso el cambio en los 15 ficheros es
import→import (`ValidationMessagePipe` → `ValidationMessageLegacyPipe`), nunca
una eliminación. La clase legacy conserva el selector `validationMessage`, así
que sigue siendo la que satisface ese binding.

### D5 — El codegen emite `ValidationMessagePipe` desde `@aurora`

Los dos templates de formulario empujan hoy `'SignalValidationMessagePipe'` a
`auroraImports` y `componentImports`. Tras el rename, el símbolo canónico para
el pipe de Signal Forms es `ValidationMessagePipe`, así que ambos arrays empujan
`'ValidationMessagePipe'`. El partial `field-errors.eta` sigue emitiendo el
binding `| signalValidationMessage` (selector intacto), que resuelve contra la
clase canónica `ValidationMessagePipe` (selector `signalValidationMessage`). El
formulario importa la clase canónica; el template la invoca por su selector. Sin
desajuste.

### D6 — El acoplamiento codegen↔barrel obliga a aplicar Fase 1 en lote con el espejo

El codegen importa un símbolo POR NOMBRE desde `@aurora`. El barrel `@aurora`
del repo solución lo exporta el frontend, no el CLI. Por tanto el nombre que el
codegen emite (`ValidationMessagePipe`) DEBE existir en el `@aurora` del frontend
en el momento de la regeneración. Este change (CLI) y su espejo (frontend) son un
único lote atómico desde la perspectiva del build del consumidor:

- CLI aplicado + frontend sin aplicar + `generate` → formulario importa
  `ValidationMessagePipe`, `@aurora` exporta `SignalValidationMessagePipe` →
  símbolo inexistente → build roto.
- frontend aplicado + CLI sin aplicar + `generate` → formulario importa
  `SignalValidationMessagePipe` (nombre viejo del codegen), `@aurora` ya solo
  exporta `ValidationMessagePipe` → build roto.

Mitigación: no regenerar hasta que AMBOS changes estén aplicados. Recogido como
restricción de coordinación en `proposal.md` y como tarea de orden en `tasks.md`.

### D7 — Disciplina eta-templating en los dos templates de formulario

El cambio en los `.eta` es de una sola palabra en cuatro `.push(...)` (dos por
template). No introduce ni elimina líneas de control, así que no hay riesgo de
whitespace nuevo. Aun así, la edición se hace dentro de las líneas existentes
`if (hasNonBooleanField) auroraImports.push('...')` / `componentImports.push('...')`
sin tocar sus tags de trim. Los tests de render del codegen asertan la cadena
emitida, así que cualquier regresión de whitespace afloraría en el diff del test.

## Alternativas rechazadas

### A2 — Cambiar el selector en Fase 1 (canonicalización completa de una vez)

Renombrar fichero+clase Y selector ahora. Rechazada: colisiona (D2.1) mientras
legacy y canónico coexisten, y acopla este rename a la migración SignalForms
entera (D2.2), que aún no ha terminado. El usuario eligió explícitamente la
Estrategia A (solo nombres) por esto.

### A3 — Dejar el motor en el legacy y moverlo en Fase 2 al borrarlo

Rechazada: convierte el `rm` limpio de Fase 2 en un movimiento de motor +
re-cableado de imports en el momento más delicado (el borrado). Mover el motor
ahora (D3) hace Fase 2 trivial.

### A4 — Arreglar solo el drift del scaffold (meter el pipe signal sin renombrar)

Solo añadir `signal-validation-message.pipe.ts` al scaffold con su nombre actual,
sin canonicalizar. Rechazada: arregla el build pero NO canonicaliza, dejando el
nombre canónico ocupado por el legado — el objetivo principal del usuario. El fix
del drift y el rename son el mismo trabajo (ambos tocan el scaffold de pipes), así
que separarlos duplicaría la reconciliación `.origin` en el consumidor.

### A5 — Portar la versión RECORTADA de `DEFAULT_VALIDATION_RULES` del scaffold

Mover al canónico el diccionario recortado que hoy trae el scaffold (solo claves
clásicas). Rechazada: el pipe signal resuelve por `kind` (`minLength`/`maxLength`)
y esas claves no están en la versión recortada → errores Signal Forms sin
traducir. Se mueve la versión EXTENDIDA del frontend (D3).

## Risks / Trade-offs

- **[Build roto del consumidor si se regenera entre medias]** → mitigado por la
  restricción de coordinación (D6 / `proposal.md`): aplicar ambos changes antes
  de regenerar.
- **[Tests de render del codegen que asertan `SignalValidationMessagePipe`]** →
  señal roja esperada; la fase de apply los localiza (`rg "SignalValidationMessagePipe" test/`)
  y los pasa a `ValidationMessagePipe` (rojo→verde). NO es una regresión.
- **[Un formulario scaffold quede sin pipe del selector `validationMessage`]** →
  evitado por D4: el cambio es import→import a `ValidationMessageLegacyPipe`
  (que conserva el selector), nunca una eliminación. Verificación obligatoria
  en `tasks.md`.
- **[`DEFAULT_VALIDATION_RULES` recortado vs extendido]** → resuelto en D3/A5:
  se mueve la versión extendida.
- **[`pnpm build` necesario para el smoke de regeneración]** → los tests de
  render corren desde `src/` sin build; regenerar el consumidor sí necesita
  `dist/`. Per regla del repo ("Never build after changes"), build/regen es
  decisión de la fase de apply, no se asume aquí. Marcado como nota de tarea.

## Migration Plan

1. **Rojo (tests codegen):** localizar los tests de render que asertan
   `SignalValidationMessagePipe` en los imports del formulario emitido y
   cambiarlos a `ValidationMessagePipe`. Verlos fallar antes de tocar los `.eta`.
2. **Verde (codegen `.eta`):** cambiar `'SignalValidationMessagePipe'` →
   `'ValidationMessagePipe'` en los cuatro `.push(...)` (dos por template). Tests
   en verde.
3. **Scaffold pipes:** renombrar el clásico a `-legacy` (fichero + clase) y que
   importe el motor del canónico; añadir el fichero canónico (signal + motor
   extendido); actualizar `index.ts`.
4. **15 formularios scaffold:** `ValidationMessagePipe` → `ValidationMessageLegacyPipe`
   en import y `imports[]`; verificar que ninguno quede sin la clase del selector
   `validationMessage`.
5. **Spec:** añadir el requisito de contrato del pipe canónico a
   `frontend-module-generator`.
6. **Verificación (Complex):** `judgment-day` (doble revisión) sobre el diff;
   `pnpm test` (Mocha) verde; smoke de regeneración (decisión de apply: necesita
   build). Los `.pipe.spec.ts` que existan deben seguir verdes tras mover el
   motor.
7. **Coordinación:** NO regenerar el consumidor hasta que el espejo del frontend
   esté aplicado. Regenerar + reconciliar `.origin` solo con ambos en su sitio.

Rollback: revertir el rename del scaffold (volver el motor al clásico, quitar el
canónico, restaurar imports de los 15) y los cuatro `.push` de los `.eta`. Como
ningún selector cambió, los proyectos ya regenerados con el nombre nuevo seguirían
compilando solo si el frontend también se revierte (acoplamiento D6) — revertir
en el mismo lote.

## Open Questions

(ninguna — la estrategia (A, solo nombres) la fijó el usuario; el diferimiento
del selector está resuelto en D2; el movimiento del motor en D3; el acoplamiento
de lote en D6. El scaffold no trae specs de validation-message hoy, lo que se
deja como decisión de apply, no como ambigüedad de diseño.)
