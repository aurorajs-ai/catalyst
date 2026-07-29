# Design: canonicalize-validation-message-pipe (frontend)

## Context

`frontend/src/@aurora/pipes/` aloja los pipes de mensajes de validación (ficheros
HAND-WRITTEN, no generados por el CLI; el barrel raíz `@aurora/index.ts` hace
`export * from './pipes'`). Estado ACTUAL verificado:

```
index.ts                          → export * de signal-validation-message, to-options, validation-message
to-options.pipe.ts                → @Pipe({ name: 'toOptions' })  (fuera de alcance)
validation-message.pipe.ts        → @Pipe({ name: 'validationMessage' }), clase ValidationMessagePipe
                                     (Reactive Forms; ALOJA el motor: VALIDATION_MESSAGE_RULES,
                                      DEFAULT_VALIDATION_RULES EXTENDIDO, provideValidationMessages,
                                      tipos ValidationMessageRule / ValidationMessageRules)
signal-validation-message.pipe.ts → @Pipe({ name: 'signalValidationMessage' }), clase
                                     SignalValidationMessagePipe (Signal Forms; IMPORTA el motor
                                     vía `import { VALIDATION_MESSAGE_RULES } from './validation-message.pipe'`)
validation-message.pipe.spec.ts        → prueba ValidationMessagePipe (clásico)
signal-validation-message.pipe.spec.ts → prueba SignalValidationMessagePipe (signal)
```

Hechos verificados que enmarcan el diseño:

- **El motor YA es la versión extendida.** `DEFAULT_VALIDATION_RULES` en el
  fichero clásico ya cubre AMBOS sistemas: claves Reactive `minlength`/`maxlength`
  (payload `requiredLength`) y claves Signal Forms `minLength`/`maxLength`
  (payload homónimo), más las compartidas `required`/`min`/`max`/`email`/`pattern`.
  No hay que extender nada al moverlo; solo cambiar el fichero que lo declara.
- **El signal YA importa el motor del clásico.** Hoy:
  `signal-validation-message.pipe.ts` →
  `import { VALIDATION_MESSAGE_RULES } from './validation-message.pipe'`. Tras el
  rename, esa dependencia se INVIERTE: el legacy importará del canónico.
- **`aurora.provider.ts` consume `provideValidationMessages` del barrel raíz
  `@aurora`** (no de la ruta profunda). Mover el motor dentro del paquete no
  rompe ese consumo: el barrel sigue reexportando el mismo símbolo.
- **Ningún consumidor usa la ruta profunda `@aurora/pipes/...`** — todos importan
  desde `@aurora`. El rename de fichero es invisible; solo el nombre de CLASE
  cambia para los consumidores.
- **Ninguna spec viva nombra estos pipes** (`openspec/specs/` limpio). El contrato
  lo fija el change hermano del CLI vía `frontend-module-generator`.

## Goals / Non-Goals

**Goals:**

- Hacer del pipe Signal Forms el ESTÁNDAR canónico: fichero
  `validation-message.pipe.ts`, clase `ValidationMessagePipe`.
- Degradar el pipe Reactive Forms a legado: fichero
  `validation-message-legacy.pipe.ts`, clase `ValidationMessageLegacyPipe`.
- Mover el motor compartido (token, defaults, provider, tipos) al fichero
  canónico; el legacy lo importa de allí.
- Realinear los imports de los 15 formularios consumidores con los nuevos nombres
  de clase, SIN tocar sus templates.
- Mantener TODOS los selectores intactos (Fase 2): cero cambio de comportamiento
  en templates.
- Renombrar y reapuntar los dos `.spec.ts` para que sigan verdes.

**Non-Goals:**

- Cambiar cualquier `@Pipe({ name })` (selector) — Fase 2.
- Borrar el pipe legacy — Fase 2.
- Tocar el repo `aurora-catalyst-cli` (scaffold + codegen) — change espejo
  separado.
- Tocar `to-options.pipe.ts` ni ningún otro pipe.
- Migrar formularios entre modos (Reactive ↔ Signal): este change NO convierte
  ningún formulario; solo renombra el símbolo que cada uno ya consume.
- Crear una capability/spec nueva para gobernar el rename (es runtime, no
  comportamiento especificado; ver `proposal.md` `## Spec delta`).

## Decisions

### D1 — Estrategia A: canonicalizar NOMBRES ya, diferir SELECTOR y borrado

Se renombra fichero + clase en esta Fase 1, y se deja el selector y el borrado
del legacy para Fase 2. Decisión tomada por el usuario; aquí se documenta el
porqué de la separación en dos fases.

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
   Angular. Mantener `signalValidationMessage` en el canónico y `validationMessage`
   en el legacy evita la colisión mientras ambos coexisten.

2. **Gating de la migración SignalForms.** El selector `validationMessage` lo
   usan HOY ~9 formularios clásicos (los `$safeNavigationMigration(...) | validationMessage`).
   Cambiar el selector del canónico a `validationMessage` obligaría a reescribir
   simultáneamente TODOS esos templates para que apunten al nuevo binding. Ese
   swap masivo solo es seguro cuando la migración SignalForms haya retirado el
   último uso clásico — momento en el que el legacy puede borrarse y
   `validationMessage` queda libre para el canónico. Hacerlo antes acopla este
   rename a la migración entera; separarlo lo desacopla.

En resumen: renombrar fichero+clase es seguro YA (no afecta a ningún binding de
template, que se resuelve por SELECTOR, no por nombre de clase); cambiar el
selector NO lo es hasta Fase 2.

### D3 — El motor compartido se mueve al canónico AHORA (inversión de la dependencia actual)

El motor compartido es: `InjectionToken VALIDATION_MESSAGE_RULES`,
`DEFAULT_VALIDATION_RULES` (versión extendida), `provideValidationMessages()`, y
los tipos `ValidationMessageRule` / `ValidationMessageRules`.

Estado ACTUAL (frontend): el motor vive en el fichero clásico
(`validation-message.pipe.ts`) y el signal lo importa:

```ts
// signal-validation-message.pipe.ts (HOY)
import { VALIDATION_MESSAGE_RULES } from './validation-message.pipe';
```

Tras este change la dependencia se INVIERTE — el motor vive en el canónico
(signal, renombrado a `validation-message.pipe.ts`) y el legacy lo importa:

```ts
// validation-message-legacy.pipe.ts (Reactive Forms, legacy, DESPUÉS)
import { VALIDATION_MESSAGE_RULES } from './validation-message.pipe';
// ...usa el token; ya no declara el motor.
```

**Por qué mover el motor en Fase 1 y no en Fase 2:** el borrado del legacy
(Fase 2) debe ser un `rm` limpio. Si el motor siguiera en el legacy en Fase 2,
borrar el legacy obligaría a mover el motor EN ESE momento — un cambio extra,
arriesgado, en el momento del borrado. Moviéndolo ahora, Fase 2 es solo
eliminación. El motor queda donde permanecerá para siempre desde el primer día.

**Detalle de ejecución (mecánico, no ambiguo):** como el motor YA es la versión
extendida y el signal YA lo importa, el "movimiento" se materializa así durante
el rename:

- El fichero signal renombrado a `validation-message.pipe.ts` (canónico)
  ABSORBE el bloque del motor (token, `DEFAULT_VALIDATION_RULES`, provider,
  tipos) que hoy está en el clásico, y BORRA su línea
  `import { VALIDATION_MESSAGE_RULES } from './validation-message.pipe'` (ya no
  importa de fuera: lo declara él).
- El fichero clásico renombrado a `validation-message-legacy.pipe.ts` (legacy)
  BORRA el bloque del motor y AÑADE
  `import { VALIDATION_MESSAGE_RULES } from './validation-message.pipe'`.

### D4 — El rename de clase NO rompe ningún template (resolución por selector)

Angular resuelve un pipe en un template por su SELECTOR (`@Pipe({ name })`), no
por el nombre de su clase TypeScript. El nombre de clase solo importa en el
`import` y en el array `imports` del `@Component`. Por eso:

- Renombrar `SignalValidationMessagePipe` → `ValidationMessagePipe` (canónico)
  obliga a actualizar el `import` y el `imports[]` de los 6 formularios signal
  que la consumen, pero NO toca su markup (`| signalValidationMessage` sigue
  resolviendo porque el selector no cambió).
- Renombrar `ValidationMessagePipe` → `ValidationMessageLegacyPipe` (legacy)
  obliga a actualizar el `import` y el `imports[]` de los 9 formularios clásicos
  que la consumen, pero NO toca su markup (`| validationMessage` sigue
  resolviendo porque el selector no cambió).

**Verificación obligatoria de los 15 formularios:** si un formulario dejara de
importar la clase del selector que su template usa (es decir, si quitáramos el
import sin sustituirlo por el nuevo nombre), su binding `| validationMessage` o
`| signalValidationMessage` quedaría sin pipe declarado → error de compilación
de plantilla. Por eso el cambio en los 15 ficheros es import→import (renombrado),
nunca una eliminación.

### D5 — Los `.spec.ts` siguen verdes tras el rename (mismo comportamiento)

Los dos `.spec.ts` prueban comportamiento que NO cambia: el motor es el mismo
(mismas reglas, misma versión extendida), solo cambia el fichero que lo declara
y el nombre de la clase bajo prueba.

- `signal-validation-message.pipe.spec.ts` → `validation-message.pipe.spec.ts`:
  cambia `import { SignalValidationMessagePipe } from './signal-validation-message.pipe'`
  a `import { ValidationMessagePipe } from './validation-message.pipe'`, y todas
  las referencias a la clase en el cuerpo del test. Los casos (mapeo de `kind`,
  memoización, fallbacks, `params()` que lanza) son idénticos.
- `validation-message.pipe.spec.ts` → `validation-message-legacy.pipe.spec.ts`:
  cambia `import { ValidationMessagePipe } from './validation-message.pipe'` a
  `import { ValidationMessageLegacyPipe } from './validation-message-legacy.pipe'`,
  y las referencias a la clase. Los casos (claves clásicas y de Signal Forms
  contra el motor compartido) son idénticos.

El bloque `describe('...')` puede actualizarse al nuevo nombre por claridad, pero
no es un requisito de comportamiento.

### D6 — El acoplamiento codegen↔barrel obliga a aplicar Fase 1 en lote con el espejo del CLI

El codegen del CLI importa un símbolo POR NOMBRE desde `@aurora`. El barrel
`@aurora` lo exporta este repo (frontend), no el CLI. Por tanto el nombre que el
codegen emite (`ValidationMessagePipe`, tras el change del CLI) DEBE existir en el
`@aurora` de este repo en el momento de la regeneración. Este change (frontend) y
su espejo (CLI) son un único lote atómico desde la perspectiva del build del
consumidor:

- CLI aplicado + frontend sin aplicar + `generate` → formulario importa
  `ValidationMessagePipe`, `@aurora` exporta `SignalValidationMessagePipe` →
  símbolo inexistente → build roto.
- frontend aplicado + CLI sin aplicar + `generate` → formulario importa
  `SignalValidationMessagePipe` (nombre viejo del codegen), `@aurora` ya solo
  exporta `ValidationMessagePipe` → build roto.

Mitigación: no regenerar hasta que AMBOS changes estén aplicados. Recogido como
restricción de coordinación en `proposal.md` y como tarea de orden en `tasks.md`.

### D7 — `aurora.provider.ts` NO se toca (símbolo estable en el barrel)

`provideValidationMessages` se mueve de fichero DENTRO de `@aurora/pipes/`, pero
el barrel `@aurora/pipes/index.ts` lo reexporta vía `export *` igual antes y
después (sale del canónico en vez del clásico). El barrel raíz `@aurora/index.ts`
hace `export * from './pipes'`. Por tanto `import { provideValidationMessages } from '@aurora'`
en `aurora.provider.ts` sigue resolviendo el MISMO símbolo. Cero cambios ahí —
solo una verificación de no-regresión en `tasks.md`.

### D8 — Editar los formularios generados a mano es correcto (sin shadow module)

Los 15 formularios llevan `@aurora-catalyst-generated`. En esta Fase 1 se editan
a mano (solo import + `imports[]`) SIN regenerar. Esto es correcto y es el
patrón esperado: la reconciliación `.origin` maneja la próxima regeneración (una
vez aplicados ambos changes). NO se crea un módulo paralelo para "evitar tocar el
generado" (antipatrón shadow-module, bloqueado por el architecture-checkpoint).
Regenerar AHORA volcaría los clásicos a Signal Forms (migración SignalForms,
fuera de alcance), así que NO se regenera en esta fase.

## Alternativas rechazadas

### A2 — Cambiar el selector en Fase 1 (canonicalización completa de una vez)

Renombrar fichero+clase Y selector ahora. Rechazada: colisiona (D2.1) mientras
legacy y canónico coexisten, y acopla este rename a la migración SignalForms
entera (D2.2), que aún no ha terminado. El usuario eligió explícitamente la
Estrategia A (solo nombres) por esto.

### A3 — Dejar el motor en el legacy y moverlo en Fase 2 al borrarlo

Rechazada: convierte el `rm` limpio de Fase 2 en un movimiento de motor +
re-cableado de imports en el momento más delicado (el borrado). Mover el motor
ahora (D3) hace Fase 2 trivial. Además invierte ya la dependencia que hoy es
`signal → clásico` a `legacy → canónico`, que es la dirección final.

### A4 — No renombrar los `.spec.ts`, solo apuntar los imports

Dejar los nombres de fichero `*.spec.ts` viejos y solo cambiar el `import` de la
clase. Rechazada: rompe la convención fichero-pipe ↔ fichero-spec (un
`signal-validation-message.pipe.spec.ts` que ya no prueba un
`signal-validation-message.pipe.ts` inexistente confunde y crea drift). El rename
del spec acompaña al rename del pipe.

### A5 — Inventar una capability `frontend-validation-pipes` para el spec delta

Crear una spec nueva en `openspec/specs/` que describa el contrato de los pipes.
Rechazada: es un rename de runtime sin comportamiento nuevo; el contrato ya lo
fija el change del CLI vía `frontend-module-generator`. Crear una capability solo
para documentar un rename viola la regla de no inventar specs sin una capability
que las gobierne (ver `proposal.md` `## Spec delta`).

## Risks / Trade-offs

- **[Build roto del consumidor si se regenera entre medias]** → mitigado por la
  restricción de coordinación (D6 / `proposal.md`): aplicar ambos changes antes
  de regenerar.
- **[Un formulario quede sin el pipe de su selector]** → evitado por D4: el
  cambio es import→import (renombrado), nunca una eliminación. Verificación
  obligatoria en `tasks.md` (`rg` global de los símbolos viejos y nuevos).
- **[`.spec.ts` rotos tras mover el motor]** → no debería: el motor es el mismo
  símbolo (mismo token, mismas reglas), solo cambia el fichero declarante. D5
  fija el ajuste mínimo (import + nombre de clase). `pnpm --filter aurora-front test`
  los valida en verify.
- **[`aurora.provider.ts` rompe al mover el provider]** → resuelto en D7: el
  barrel reexporta el mismo símbolo; consumo intacto. Verificación de
  no-regresión en `tasks.md`.
- **[Diagnósticos del editor `Cannot find module '@aurora'` / `@spartan-ng/helm/*`
  / `@src/src/...`]** → ruido del TS server (path resolution; nótese el `src/src`
  duplicado), NO errores reales del código actual. Se trabaja desde los ficheros
  reales; la verificación real es el build/test de la fase verify. No actuar
  sobre esos diagnósticos.

## Migration Plan

1. **`@aurora/pipes/` — rename canónico (signal → `validation-message`):**
   renombrar `signal-validation-message.pipe.ts` → `validation-message.pipe.ts`;
   clase `SignalValidationMessagePipe` → `ValidationMessagePipe`; ABSORBER el
   bloque del motor; BORRAR el `import { VALIDATION_MESSAGE_RULES }`. Selector
   `signalValidationMessage` intacto.
2. **`@aurora/pipes/` — rename legacy (clásico → `validation-message-legacy`):**
   renombrar `validation-message.pipe.ts` → `validation-message-legacy.pipe.ts`;
   clase `ValidationMessagePipe` → `ValidationMessageLegacyPipe`; BORRAR el bloque
   del motor; AÑADIR `import { VALIDATION_MESSAGE_RULES } from './validation-message.pipe'`.
   Selector `validationMessage` intacto.
3. **Barrel:** actualizar las dos rutas `export *` en `index.ts`.
4. **Specs:** renombrar y reapuntar los dos `.spec.ts` (D5).
5. **6 formularios signal:** `SignalValidationMessagePipe` → `ValidationMessagePipe`
   en import y `imports[]`.
6. **9 formularios clásicos:** `ValidationMessagePipe` → `ValidationMessageLegacyPipe`
   en import y `imports[]`.
7. **Verificación global (`rg`):** ningún `SignalValidationMessagePipe` superviva;
   ningún `ValidationMessagePipe` "pelado" en consumidores (todos deben ser
   `ValidationMessageLegacyPipe` o el canónico); selectores de template intactos;
   `aurora.provider.ts` intacto.
8. **Verificación (Complex):** `pnpm --filter aurora-front test` verde (los dos
   `.pipe.spec.ts` siguen verdes tras mover el motor); build del frontend verde;
   `judgment-day` (doble revisión) sobre el diff.
9. **Coordinación:** NO regenerar el consumidor hasta que el espejo del CLI esté
   aplicado. Regenerar + reconciliar `.origin` solo con ambos en su sitio.

Rollback: revertir los renames de `@aurora/pipes/` (volver el motor al clásico,
restaurar el `import` del signal, restaurar los nombres de clase) y los imports
de los 15 formularios. Como ningún selector cambió, los formularios ya editados
solo compilan contra el `@aurora` correspondiente — revertir en el mismo lote que
el espejo del CLI (acoplamiento D6).

## Open Questions

(ninguna — la estrategia (A, solo nombres) la fijó el usuario; el diferimiento
del selector está resuelto en D2; el movimiento/inversión del motor en D3; la
no-regresión del provider en D7; el acoplamiento de lote en D6. No hay spec delta
porque ninguna capability viva gobierna estos pipes — resuelto en `proposal.md`
`## Spec delta`.)
