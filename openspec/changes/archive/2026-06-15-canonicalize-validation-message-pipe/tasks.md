# Tasks: canonicalize-validation-message-pipe (frontend)

Quality tier: **Complex** (cambio de framework cross-repo, rename de superficie
pública de `@aurora/pipes/` + movimiento de motor compartido + realineado de 15
formularios). TDD: los `*.pipe.spec.ts` ya existen y prueban el comportamiento
que NO cambia; tras mover el motor DEBEN seguir verdes (no se escribe lógica
nueva, así que no hay ciclo red→green nuevo — la red es "los specs renombrados
siguen pasando"). Verification gate: `judgment-day` (doble revisión) sobre el
diff. Test runner del frontend: `pnpm --filter aurora-front test` (ejecuta
`ng test`). Para una suite acotada al pipe:
`pnpm --filter aurora-front test -- --include='**/validation-message*.pipe.spec.ts'`.

> Restricción de coordinación (ver `proposal.md` / `design.md` D6): este change
> y su espejo en el CLI (`aurora-catalyst-cli`) se aplican JUNTOS. NO regenerar
> ningún módulo del repo solución hasta que AMBOS estén aplicados — una
> regeneración intermedia rompe el build.

## 1. `@aurora/pipes/` — rename del canónico (signal → `validation-message`)

- [ ] 1.1 RENAME
  `frontend/src/@aurora/pipes/signal-validation-message.pipe.ts` →
  `frontend/src/@aurora/pipes/validation-message.pipe.ts`. Renombrar la clase
  `SignalValidationMessagePipe` → `ValidationMessagePipe`. MANTENER el selector
  `@Pipe({ name: 'signalValidationMessage', pure: false })`. ABSORBER en este
  fichero el bloque del motor compartido (token `VALIDATION_MESSAGE_RULES`,
  `DEFAULT_VALIDATION_RULES` versión EXTENDIDA, `provideValidationMessages()`,
  tipos `ValidationMessageRule` / `ValidationMessageRules`) que hoy vive en el
  clásico. BORRAR de este fichero la línea
  `import { VALIDATION_MESSAGE_RULES } from './validation-message.pipe';` (ahora
  el motor lo declara él mismo). Conservar todos los comentarios JSDoc
  (`SignalFormValidationError`, memoización, fallbacks, fix D/E).
- [ ] 1.2 Actualizar el JSDoc del bloque del motor si nombra al pipe clásico por
  su nombre viejo (`{@link ValidationMessagePipe}` en el JSDoc del signal pasa a
  referenciar el legacy con su nuevo nombre, o se reescribe en prosa). Cambio de
  comentario, no de comportamiento.

## 2. `@aurora/pipes/` — rename del legacy (clásico → `validation-message-legacy`)

- [ ] 2.1 RENAME
  `frontend/src/@aurora/pipes/validation-message.pipe.ts` →
  `frontend/src/@aurora/pipes/validation-message-legacy.pipe.ts`. Renombrar la
  clase `ValidationMessagePipe` → `ValidationMessageLegacyPipe`. MANTENER el
  selector `@Pipe({ name: 'validationMessage', pure: false })`. BORRAR de este
  fichero el bloque del motor (token, `DEFAULT_VALIDATION_RULES`, provider,
  tipos) — ahora vive en el canónico. AÑADIR
  `import { VALIDATION_MESSAGE_RULES } from './validation-message.pipe';`.
  Conservar todos los comentarios JSDoc del pipe legacy.

## 3. `@aurora/pipes/` — barrel + specs

- [ ] 3.1 EDIT `frontend/src/@aurora/pipes/index.ts`: actualizar las dos rutas
  `export *`. Resultado esperado (orden indiferente):
  `export * from './validation-message.pipe';` (canónico),
  `export * from './validation-message-legacy.pipe';` (legacy),
  `export * from './to-options.pipe';` (intacto).
- [ ] 3.2 RENAME
  `frontend/src/@aurora/pipes/signal-validation-message.pipe.spec.ts` →
  `frontend/src/@aurora/pipes/validation-message.pipe.spec.ts`. Cambiar
  `import { SignalValidationMessagePipe } from './signal-validation-message.pipe';`
  → `import { ValidationMessagePipe } from './validation-message.pipe';` y todas
  las referencias a la clase en el cuerpo (`describe`, `let pipe`, `new`,
  providers). Casos idénticos.
- [ ] 3.3 RENAME
  `frontend/src/@aurora/pipes/validation-message.pipe.spec.ts` →
  `frontend/src/@aurora/pipes/validation-message-legacy.pipe.spec.ts`. Cambiar
  `import { ValidationMessagePipe } from './validation-message.pipe';` →
  `import { ValidationMessageLegacyPipe } from './validation-message-legacy.pipe';`
  y las referencias a la clase. Casos idénticos.

## 4. Formularios signal (6) — `SignalValidationMessagePipe` → `ValidationMessagePipe`

Cambiar el `import { SignalValidationMessagePipe } from '@aurora'` →
`import { ValidationMessagePipe } from '@aurora'` y la entrada del array `imports`
del `@Component`. NO eliminar el import (eliminarlo dejaría el binding
`| signalValidationMessage` sin pipe → error de plantilla). El selector
`signalValidationMessage` del template NO se toca (design.md D4).

- [ ] 4.1 `frontend/src/app/domains/admin/bounded-contexts/o-auth/client/features/client-form.component.ts`
- [ ] 4.2 `frontend/src/app/domains/admin/bounded-contexts/iam/tag/features/tag-form.component.ts`
- [ ] 4.3 `frontend/src/app/domains/admin/bounded-contexts/iam/tenant/features/tenant-form.component.ts`
- [ ] 4.4 `frontend/src/app/domains/admin/bounded-contexts/iam/bounded-context/features/bounded-context-form.component.ts`
- [ ] 4.5 `frontend/src/app/domains/admin/bounded-contexts/iam/permission/features/permission-form-embed.component.ts`
- [ ] 4.6 `frontend/src/app/domains/admin/bounded-contexts/iam/permission/features/permission-form.component.ts`

> NOTA de inventario (verificado): los conjuntos signal y clásico son DISJUNTOS —
> NINGÚN fichero importa los dos pipes a la vez. La confusión potencial es que
> `SignalValidationMessagePipe` CONTIENE la subcadena `ValidationMessagePipe`; un
> `rg` sin límite de palabra mezcla ambos. La discriminación correcta es por
> límite de palabra y por el prefijo `Signal`: 6 ficheros importan SOLO
> `SignalValidationMessagePipe` (sección 4) y 9 ficheros importan SOLO el clásico
> `ValidationMessagePipe` (sección 5). Total: 15 ficheros distintos.

## 5. Formularios clásicos (9) — `ValidationMessagePipe` → `ValidationMessageLegacyPipe`

Ficheros que importan el clásico `ValidationMessagePipe` desde `@aurora` (y NO el
signal). Cambiar el `import { ValidationMessagePipe } from '@aurora'` →
`import { ValidationMessageLegacyPipe } from '@aurora'` y la entrada del array
`imports` del `@Component`. NO eliminar el import (el binding `| validationMessage`
quedaría sin pipe → error de plantilla). El selector `validationMessage` del
template NO se toca (design.md D4).

- [ ] 5.1 `frontend/src/app/domains/admin/bounded-contexts/hub/app/features/app-form.component.ts`
- [ ] 5.2 `frontend/src/app/domains/admin/bounded-contexts/iam/role/features/role-form.component.ts`
- [ ] 5.3 `frontend/src/app/domains/admin/bounded-contexts/iam/user/features/user-form.component.ts`
- [ ] 5.4 `frontend/src/app/domains/admin/bounded-contexts/iam/account/features/account-form.component.ts`
- [ ] 5.5 `frontend/src/app/domains/admin/bounded-contexts/o-auth/access-token/features/access-token-form.component.ts`
- [ ] 5.6 `frontend/src/app/domains/admin/bounded-contexts/o-auth/authorization-code/features/authorization-code-form.component.ts`
- [ ] 5.7 `frontend/src/app/domains/admin/bounded-contexts/o-auth/application/features/application-form.component.ts`
- [ ] 5.8 `frontend/src/app/domains/admin/bounded-contexts/o-auth/scope/features/scope-form.component.ts`
- [ ] 5.9 `frontend/src/app/domains/admin/bounded-contexts/o-auth/refresh-token/features/refresh-token-form.component.ts`

> Inventario verificado: 15 ficheros distintos en total = 6 signal-only
> (sección 4) + 9 classic-only (sección 5), conjuntos disjuntos. La nota del
> briefing del CLI estimaba "≈9-10 clásicos"; el conteo real exacto de
> classic-only es 9.

## 6. Verificación de integridad (rg)

- [ ] 6.1 `rg -n "SignalValidationMessagePipe" frontend/src` debe devolver CERO
  resultados (ni en `@aurora/pipes/`, ni en specs, ni en formularios). El símbolo
  viejo desaparece por completo.
- [ ] 6.2 `rg -nP "(?<!Signal)\bValidationMessagePipe\b" frontend/src/app` solo
  debe aparecer como el canónico (ex-signal) en los 6 formularios signal. NINGÚN
  consumidor clásico debe quedar con `ValidationMessagePipe` "pelado" para el
  binding `| validationMessage`: ese binding lo sirve ahora
  `ValidationMessageLegacyPipe`.
- [ ] 6.3 `rg -n "ValidationMessageLegacyPipe" frontend/src/app` aparece exactamente
  en los 9 formularios classic-only de la sección 5.
- [ ] 6.4 `rg -n "validationMessage|signalValidationMessage" frontend/src/app`
  confirma que los SELECTORES de template (`| validationMessage`,
  `| signalValidationMessage`) siguen intactos en los 15 formularios.
- [ ] 6.5 `aurora.provider.ts` intacto: `rg -n "provideValidationMessages|from '@aurora'"
  frontend/src/app/aurora.provider.ts` sigue importando `provideValidationMessages`
  desde `@aurora` (línea ~19) e invocándolo (línea ~55). El barrel reexporta el
  mismo símbolo desde el canónico (design.md D7) — NO requiere edición.
- [ ] 6.6 `frontend/src/@aurora/pipes/` contiene exactamente:
  `validation-message.pipe.ts` (canónico, motor), `validation-message-legacy.pipe.ts`
  (legacy, importa motor), `validation-message.pipe.spec.ts`,
  `validation-message-legacy.pipe.spec.ts`, `to-options.pipe.ts`,
  `to-options.pipe.spec.ts`, `index.ts`. NINGÚN `signal-validation-message.*`
  superviviente.

## 7. Verify + verification gate (Complex)

- [ ] 7.1 `pnpm --filter aurora-front test` verde. Los dos `.pipe.spec.ts`
  renombrados DEBEN seguir verdes tras mover el motor al canónico — el token,
  defaults, provider y tipos son los mismos símbolos, solo cambia el fichero que
  los declara y el nombre de la clase bajo prueba (design.md D5).
- [ ] 7.2 Build del frontend verde (`pnpm --filter aurora-front build`) — confirma
  que ningún template quedó sin el pipe de su selector y que el barrel resuelve.
  (Decisión de la fase de apply cuándo correr el build; aquí queda anotado como
  evidencia exigida del gate Complex.)
- [ ] 7.3 `judgment-day` (doble revisión adversarial) en contexto FRESCO sobre el
  diff. Juzgar CALIDAD de los specs renombrados: cada `.pipe.spec.ts` debe FALLAR
  si el motor se hubiera movido mal (p. ej. si el legacy dejara de importar
  `VALIDATION_MESSAGE_RULES` del canónico, o si el canónico no declarara la
  versión extendida). Corregir hallazgos confirmados.
- [ ] 7.4 Security gate: NO se dispara — el cambio toca el pipe de mensajes de
  validación y nombres de import; no toca auth/secrets/endpoints/uploads/raw
  queries. Saltar `/security-review`.

## 8. Coordinación + regeneración del consumidor (decisión de apply)

- [ ] 8.1 NO regenerar el repo solución hasta que el change espejo del CLI
  (`aurora-catalyst-cli`: scaffold `@aurora/pipes/` renombrado + codegen `.eta`
  emitiendo `ValidationMessagePipe`) esté aplicado. Regenerar con solo uno de los
  dos rompe el build (design.md D6).
- [ ] 8.2 Tras adoptar AMBOS changes, una regeneración futura de cualquier módulo
  con formulario reescribirá el import del pipe como propuesta `.origin`.
  Resolución esperada: `catalyst origin diff` muestra SOLO el cambio de nombre del
  import (`SignalValidationMessagePipe` → `ValidationMessagePipe`); ningún
  selector cambia → el markup del formulario es idéntico. `catalyst origin accept`
  por fichero.
- [ ] 8.3 Nota Fase 2 (futuro, fuera de alcance): swap del selector
  (`signalValidationMessage` → `validationMessage` en el canónico) + borrado del
  legacy, gated por el fin de la migración SignalForms.
