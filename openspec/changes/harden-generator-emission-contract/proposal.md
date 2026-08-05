## Why

El archive de `static-graphql-documents` (2026-07-25) dejó nueve follow-ups. Tres ya han caducado o
no son trabajo de generador (se documentan abajo); cuatro siguen vivos y comparten **una sola raíz**:
el generador emite —o mantiene en sitio— superficie que no se corresponde con la capacidad realmente
declarada, y lo hace **en silencio**.

**Agrupación (justificación en una línea):** los cuatro defectos son la misma familia — *lo que el
generador emite o parchea debe coincidir con la capacidad declarada, y toda mutación en sitio debe
ser auditable* — por eso van en un único change; los defectos UX del gestor de traducciones viven en
otro carril (`fix-translation-editing-ux`) porque tocan plantillas, capacidades y riesgo distintos.

Los cuatro, verificados hoy contra el código (no contra el memo):

1. **`CodeWriter` bypassa por completo el mecanismo `.origin` + `ignored file`** (follow-up #5). El
   contrato de reconciliación vive **solo** en `file-writer.ts` (`handleExistingFile`: sentinel
   `ignored file` → skip; hash divergente → `.origin`). Los **quince** parcheadores en sitio de
   `code-writer.ts` (ts-morph, entre ellos `generateFrontRoutes`, `generateFrontNavigation`,
   `declareFrontComponents`, `registerBcInDrizzleAggregation`…) escriben directamente con
   `saveAndTrack()`: no leen el sentinel, no consultan el lockfile y **no registran qué han
   cambiado** (`safeCodeWriterRun` solo loguea si algo *falla*). De ahí que el `--force` masivo de
   aquel change resucitara rutas borradas a propósito en `iam.routes.ts` y
   `business-partner-portal.routes.ts` y que nadie lo viera hasta revisar el `git diff`. Hoy **no
   existe ninguna forma** de decirle al generador "este fichero ya no lo tocas": el único opt-out del
   proyecto (`catalyst origin ignore`) es invisible para estos quince métodos.

2. **Inyección `Router` muerta** (follow-up #6). En `__module_name__-list.component.ts.eta` el import
   y la inyección se gatean por `!isDialog` (líneas 147 y 441-443), pero el único uso —
   `this.router.navigate([... '/edit', id])`, línea 663 — está dentro de `!updateByIdExcluded`. Un
   módulo en modo `view` con `updateById` excluido emite un `private readonly router = inject(Router)`
   que nadie usa.

3. **Diálogo inerte** (follow-up #7). El bloque `<hlm-dialog>` + señales de estado + `onDialogSave()`
   + el `<au-<mod>-form/>` embebido se gatean **solo** por `isDialog` (líneas 391-395, 484-486,
   647-660). Con `create` **y** `updateById` ambos excluidos, `onNew()` y `onEdit()` desaparecen y el
   diálogo queda emitido sin ningún affordance que lo abra — código muerto que además arrastra
   `useAggregateShell` cuando bastaría `useGraphqlList`.

4. **El guard de colisión de nombre de operación no cubre los `additionalApi`** (follow-up #8).
   `validateOperationNameCollision` (`front.handler.ts` L644) solo detecta el caso degenerado
   `moduleName`/`moduleNames` colapsando en el mismo PascalCase. Un `additionalApi` cuyo nombre
   derivado (`PascalCase(bc) + PascalCase(action) + segmentos`) coincida con una de las diez
   operaciones estándar del mismo módulo — o con otro `additionalApi` del mismo YAML — pasa el guard
   y **corrompe** los tipos de `typescript-operations`, que mantiene un registro global de nombres de
   operación. El incidente real de aquel change (`iamForgotPasswordUser` colisionando con el
   `additionalApi` generado de `iam/user`) es exactamente esta clase de fallo.

### Follow-ups caducados o fuera de carril (verificados, no se abordan aquí)

- **#2 (flag declarativo de campo sensible) — RESUELTO**, superado por `add-secret-property-type`
  (archivado 2026-07-26). El flag declarativo **es el `type`**: `isMaskedReadProperty` (`secret` OR
  `password`, `property-predicates.ts` L65) filtra el fragment (propias y subselecciones de relación)
  y las columnas de listado, y ya existe el requisito *"masked-on-read scalars (`secret` and
  `password`) are excluded from the aggregate fragment"* en `frontend-graphql-documents`. Cubre 2 de
  las 3 divergencias del memo (`iam/user.password`, `iam/account.user.{password,
  twoFactorAuthenticationSecret, rememberToken}`); la tercera no es un hueco de generador sino la
  decisión de producto #4 (ver Open question del design).
- **#3 (enmascarado server-side) — RESUELTO**: `iam-user.field-schema.ts` declara
  `twoFactorAuthenticationSecret` y `rememberToken` como `type: 'secret'`, con test que lo fija
  (`iam-user.field-schema.spec.ts`, `BR-IAM-USER-001`).
- **#1 (additionalApis de forma bespoke)** y **#9 (fragment vacío en aggregate degenerado)** siguen
  abiertos pero son extensiones de plantilla de otra naturaleza (nuevo contrato de emisión, no
  higiene del actual); quedan fuera del alcance de este change.

## What Changes

- **`CodeWriter` participa del contrato de reconciliación**: todo parcheador en sitio SHALL respetar
  el sentinel `ignored file` (el opt-out declarativo que ya existe, hoy solo honrado por
  `file-writer.ts`) y SHALL registrar cada mutación efectiva en el log de la ejecución, con recuento
  en el resumen final. Sin adivinanzas sobre rutas borradas: el remedio schema-first para "esta ruta
  no debe existir" sigue siendo `excludedOperations` (ya soportado por `generateFrontRoutes`); lo que
  se cierra es (a) la ausencia total de opt-out y (b) la invisibilidad de la mutación.
- **Sin inyección `Router` muerta**: en modo `view`, el import y la inyección de `Router` se emiten
  solo si alguna ruta de código emitida los usa.
- **Sin diálogo inerte**: en `detailMode: dialog` con `create` y `updateById` ambos excluidos, no se
  emite ni el diálogo, ni su estado, ni `onDialogSave()`, ni el form embebido; el listado consume
  `useGraphqlList` como cualquier listado sin detalle.
- **Guard de colisión ampliado a los `additionalApi`**: la generación falla rápido (antes de escribir
  ningún fichero) si el nombre de operación derivado de un `additionalApi` colisiona con una de las
  diez operaciones estándar del módulo o con otro `additionalApi` del mismo YAML, nombrando el
  ofensor y el remedio.
- **No se toca** el schema YAML (`aurora-json-schema`): ninguno de los cuatro defectos requiere
  vocabulario nuevo en `aurora-2.0.json`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `module-generation-cli`: se añade el requisito de que los parcheadores en sitio del `CodeWriter`
  honren el sentinel `ignored file` y registren toda mutación efectiva — hoy el contrato
  `.origin`/`ignore` solo cubre los ficheros renderizados por plantilla.
- `frontend-graphql-documents`: se extiende el requisito de gating end-to-end de `excludedOperations`
  (sin `Router` muerto en modo `view`; sin diálogo inerte cuando `create` y `updateById` están ambos
  excluidos) y el requisito de validación en build (el guard de unicidad de nombre de operación pasa
  a cubrir los `additionalApi` generados, no solo el caso `moduleName`/`moduleNames`).

## Business rules affected

- `BR-IAM-USER-001` — **mantiene**. Se cita como evidencia de que el follow-up #3 ya está cerrado
  (`twoFactorAuthenticationSecret`/`rememberToken` son `type: secret`); este change no altera la
  regla ni su enforcement.
- `BR-OAUTH-APPLICATION-001` — **mantiene**. Idem para el enmascarado de `password`, que es lo que
  hace que `isMaskedReadProperty` cubra la divergencia de `iam/user`.

Ninguna regla nueva. La decisión de producto sobre exponer el token en las admin views de
`o-auth/access-token` / `o-auth/refresh-token` (Open question del design) **podría** originar una
regla nueva, pero solo cuando el usuario la resuelva y en el change de consumidor correspondiente —
no aquí.

## Harness rules applicable

- `HR-CODEGEN-001` (blocking) — **COMPLY**. El change refuerza literalmente el enunciado de la regla:
  los ficheros generados son editables y `.origin` reconcilia. Hoy quince parcheadores escriben en
  sitio sin pasar por esa reconciliación ni por su opt-out; el cambio los alinea con el contrato en
  lugar de crear uno paralelo.
- `HR-MODES-001` (informational) — **COMPLY**. El bug es upstream y reaparece en cada regen, así que
  el fix va al codegen (Framework mode), no a un workaround replicado en cada módulo generado —
  exactamente el camino que la regla prescribe.

Ninguna otra regla activa gobierna las rutas tocadas (`packages/cli/src/generator/**`,
`packages/cli/src/templates/codegen/frontend/**`): `cliter/harness-rules/*` cubre
`backend/src/**` y `frontend/src/**`, no el generador.

## Impact

- **Código**: `packages/cli/src/generator/engine/code-writer/code-writer.ts` (quince parcheadores +
  `saveAndTrack`), `packages/cli/src/generator/handlers/front.handler.ts`
  (`validateOperationNameCollision`, `safeCodeWriterRun`),
  `packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-list.component.ts.eta`.
  Tests en `packages/cli/test/**` (runner: `pnpm --dir packages/cli test`).
- **Apps ya generadas**: ningún fichero cambia hasta el siguiente `catalyst generate`. Cuando llegue,
  un módulo en modo `view` con `updateById` excluido y un módulo `dialog` con `create`+`updateById`
  excluidos propondrán `.origin` (menos código emitido). En este repo hoy **no hay** ningún módulo en
  el caso del diálogo inerte (por eso el memo lo marcaba como teórico); sí hay módulos con
  `updateById` excluido — el `.origin` correcto ahí es **aceptar**.
- **Fallo duro nuevo**: un YAML con un `additionalApi` cuyo nombre colisione dejará de generar y
  abortará con un error nombrando el ofensor. Es el comportamiento buscado (hoy corrompe tipos en
  silencio), pero es **BREAKING** para cualquier YAML que hoy tenga esa colisión latente — hay que
  barrer `cliter/**` antes de publicar.
- **Espejo del scaffold**: este change toca `src/generator/**` y `src/templates/codegen/**`, que
  **no** son territorio del packager (que espeja `backend/`, `frontend/` y la raíz hacia
  `src/templates/{backend,frontend,monorepo}`). Aun así las tasks incluyen ejecutar
  `node scripts/packager/publish.mjs` y verificar que el espejo no cambia, para que el
  drift-check de CI no descubra una sorpresa.
- **Sin impacto cross-repo**: no se edita `aurora-json-schema`.
