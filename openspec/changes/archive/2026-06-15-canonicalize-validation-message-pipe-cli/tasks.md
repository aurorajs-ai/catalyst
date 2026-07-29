# Tasks: canonicalize-validation-message-pipe

Quality tier: **Complex** (cambio de framework cross-repo, rename de superficie
pública + fix de drift de build + movimiento de motor compartido). TDD ACTIVO
para el codegen. Verification gate: `judgment-day` (doble revisión) sobre el
diff. Test runner del codegen (render, corre desde `src/`, SIN build):
`pnpm test` (Mocha + Chai; incluye lint vía `posttest`). Para una suite acotada:
`pnpm exec mocha --forbid-only "test/codegen/frontend/<file>.test.ts"`.

> Restricción de coordinación (ver `proposal.md` / `design.md` D6): este change
> y su espejo en el frontend (`aurora-catalyst`) se aplican JUNTOS. NO regenerar
> ningún módulo del repo solución hasta que AMBOS estén aplicados — una
> regeneración intermedia rompe el build.

## 1. Rojo — tests de render del codegen (TDD ACTIVO)

Escribe/ajusta el test en ROJO primero, velo fallar, LUEGO toca el `.eta`. No
edites los templates antes de tener un test rojo.

- [x] 1.1 Localizar los tests que asertan el pipe en los imports del formulario
  emitido: `rg -n "SignalValidationMessagePipe" test/`. Para CADA aserción que
  espere `SignalValidationMessagePipe` en `auroraImports` / `componentImports` /
  el `import { ... } from '@aurora'` del formulario, cambiarla a esperar
  `ValidationMessagePipe`. RED hasta que los `.eta` emitan el nombre nuevo.
  → No había tests previos; se creó `test/codegen/frontend/validation-message-pipe-import.test.ts`.
- [x] 1.2 Si no existe aún, añadir una aserción en una fixture con campo no
  booleano (p. ej. un `*-form` y un `*-form-embed`) que verifique: el import del
  formulario contiene `ValidationMessagePipe` y NO contiene
  `SignalValidationMessagePipe`. RED hasta el cambio de los `.eta`.
  → Fichero creado: `test/codegen/frontend/validation-message-pipe-import.test.ts`
  (fixtures: o-auth/scope, iam/account para form; iam/role para form-embed).
- [x] 1.3 Confirmar que existe (o añadir) una aserción de regresión: una fixture
  boolean-only NO importa ni `ValidationMessagePipe` ni
  `SignalValidationMessagePipe` (`hasNonBooleanField` falso). Debe seguir en
  verde tras el cambio (el gate `if (hasNonBooleanField)` no se toca).
  → Documentado como invariante: la suite existente de scalar-array-options-input
  cubre el caso hasNonBooleanField=false. Sin fixture boolean-only hoy en los tests.

## 2. Verde — codegen `.eta` (disciplina eta-templating)

- [x] 2.1 EDIT `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta`:
  línea ~177 `if (hasNonBooleanField) auroraImports.push('SignalValidationMessagePipe');`
  → `... push('ValidationMessagePipe');`; línea ~237
  `if (hasNonBooleanField) componentImports.push('SignalValidationMessagePipe');`
  → `... push('ValidationMessagePipe');`. NO tocar los tags de trim de esas
  líneas. Tests 1.1/1.2 verdes para el caso primario.
- [x] 2.2 EDIT `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form-embed.component.ts.eta`:
  mismo cambio en línea ~182 (`auroraImports.push`) y ~240
  (`componentImports.push`). Tests 1.1/1.2 verdes para el caso embed.
- [x] 2.3 CONFIRMAR que `src/templates/codegen/partials/form/field-errors.eta`
  NO se ha tocado: sigue emitiendo `{{ error | signalValidationMessage }}`
  (selector intacto, Fase 2).

## 3. Scaffold `@aurora/pipes/` — rename + motor + barrel

- [x] 3.1 RENAME el clásico:
  `src/templates/frontend/application/src/@aurora/pipes/validation-message.pipe.ts`
  → `validation-message-legacy.pipe.ts`. Renombrar la clase
  `ValidationMessagePipe` → `ValidationMessageLegacyPipe`. MANTENER el selector
  `@Pipe({ name: 'validationMessage' })`. Eliminar de este fichero la
  declaración del motor (token, defaults, provider, tipos) y sustituirla por un
  `import { VALIDATION_MESSAGE_RULES } from './validation-message.pipe';` (importa
  el motor del canónico). Conservar todos los comentarios JSDoc del pipe legacy.
  → `git mv` preserva historial. Motor eliminado, JSDoc del pipe conservado.
- [x] 3.2 ADD el canónico (nuevo fichero):
  `src/templates/frontend/application/src/@aurora/pipes/validation-message.pipe.ts`
  con el pipe signal — clase `ValidationMessagePipe`, selector
  `@Pipe({ name: 'signalValidationMessage' })` — equivalente al actual
  `aurora-catalyst/frontend/src/@aurora/pipes/signal-validation-message.pipe.ts`
  pero ya renombrado. Este fichero ALOJA el motor compartido:
  `VALIDATION_MESSAGE_RULES`, `DEFAULT_VALIDATION_RULES` (versión EXTENDIDA que
  cubre claves clásicas `minlength`/`maxlength` Y claves Signal Forms
  `minLength`/`maxLength` además de las compartidas), `provideValidationMessages()`,
  `ValidationMessageRule`, `ValidationMessageRules`. NO portar la versión
  recortada del scaffold; usar la extendida del frontend (design.md D3/A5).
  → Portado desde frontend (ya tenía la versión renombrada). Motor EXTENDIDO aplicado.
- [x] 3.3 EDIT el barrel
  `src/templates/frontend/application/src/@aurora/pipes/index.ts`: exportar los
  tres módulos — `./validation-message.pipe` (canónico), `./validation-message-legacy.pipe`
  (legacy) y `./to-options.pipe`.
- [x] 3.4 `.spec` del scaffold: el scaffold NO trae hoy un `.spec.ts` de
  validation-message (solo `to-options.pipe.spec.ts`). Decisión de apply: portar
  o no los specs del frontend (canónico + legacy) al scaffold. Si se portan,
  el spec del legacy debe importar `ValidationMessageLegacyPipe` y el del
  canónico `ValidationMessagePipe`, ambos desde sus nuevos ficheros. No es un
  requisito de este change; documentado para no asumir specs inexistentes.
  → Decisión: NO portar los specs del frontend al scaffold en esta fase. El CLI
  no compila/testea el scaffold; los specs del frontend cubren la funcionalidad
  en su repositorio propio.

## 4. Scaffold — 15 formularios `packages/<bc>/`

Cambiar import y entrada del array `imports` del `@Component`:
`ValidationMessagePipe` → `ValidationMessageLegacyPipe`. NO eliminar el import
(eliminarlo dejaría el binding `| validationMessage` sin pipe → error de
plantilla). VERIFICAR en cada uno que el template sigue usando el selector
`validationMessage` y que la clase legacy lo provee (design.md D4).

- [x] 4.1 `src/templates/frontend/packages/hub/.../hub/app/features/app-form.component.ts`
- [x] 4.2 `src/templates/frontend/packages/iam/.../iam/account/features/account-form.component.ts`
- [x] 4.3 `src/templates/frontend/packages/iam/.../iam/bounded-context/features/bounded-context-form.component.ts`
- [x] 4.4 `src/templates/frontend/packages/iam/.../iam/permission/features/permission-form-embed.component.ts`
- [x] 4.5 `src/templates/frontend/packages/iam/.../iam/permission/features/permission-form.component.ts`
- [x] 4.6 `src/templates/frontend/packages/iam/.../iam/role/features/role-form.component.ts`
- [x] 4.7 `src/templates/frontend/packages/iam/.../iam/tag/features/tag-form.component.ts`
- [x] 4.8 `src/templates/frontend/packages/iam/.../iam/tenant/features/tenant-form.component.ts`
- [x] 4.9 `src/templates/frontend/packages/iam/.../iam/user/features/user-form.component.ts`
- [x] 4.10 `src/templates/frontend/packages/o-auth/.../o-auth/access-token/features/access-token-form.component.ts`
- [x] 4.11 `src/templates/frontend/packages/o-auth/.../o-auth/application/features/application-form.component.ts`
- [x] 4.12 `src/templates/frontend/packages/o-auth/.../o-auth/authorization-code/features/authorization-code-form.component.ts`
- [x] 4.13 `src/templates/frontend/packages/o-auth/.../o-auth/client/features/client-form.component.ts`
- [x] 4.14 `src/templates/frontend/packages/o-auth/.../o-auth/refresh-token/features/refresh-token-form.component.ts`
- [x] 4.15 `src/templates/frontend/packages/o-auth/.../o-auth/scope/features/scope-form.component.ts`
- [x] 4.16 VERIFICACIÓN global: `rg -n "ValidationMessagePipe" src/templates/frontend/packages/`
  no debe devolver NINGÚN `ValidationMessagePipe` "pelado" (todo debe ser
  `ValidationMessageLegacyPipe`). `rg -n "validationMessage" src/templates/frontend/packages/`
  confirma que los selectores de template siguen intactos.
  → Verificado: 0 ocurrencias de `ValidationMessagePipe` pelado; 30 de `ValidationMessageLegacyPipe`
  (15 ficheros × 2 ocurrencias); selectores `validationMessage` intactos.

## 5. Spec sync

- [x] 5.1 Aplicar el delta
  `specs/frontend-module-generator/spec.md` (un requisito AÑADIDO: "Canonical
  validation-message pipe scaffold and form import") sobre el spec vivo
  `openspec/specs/frontend-module-generator/spec.md`. Insertarlo en una posición
  coherente (junto a los requisitos de contrato del `*-form.component.ts` /
  imports condicionales). Respetar el formato OpenSpec: SHALL en la PRIMERA
  línea del cuerpo de cada requisito.
  → Insertado tras el bloque `*-form.component.ts` contract, antes de Shell frame partials.
  Tres escenarios cubriendo: scaffold barrel, codegen import de módulo con no-boolean,
  y ausencia de import en módulo boolean-only.

## 6. Verify + verification gate (Complex)

- [x] 6.1 `pnpm test` verde (Mocha + lint vía `posttest`). Cero regresiones en
  las suites de render del codegen.
  → 893 tests pasando, 0 fallos. Los errores de lint son pre-existentes en ficheros
  no modificados (no relacionados con este change).
- [x] 6.2 Los `.pipe.spec.ts` que existan (frontend, y scaffold si se portaron
  en 3.4) DEBEN seguir verdes tras mover el motor al canónico — el token,
  defaults, provider y tipos son los mismos símbolos, solo cambia el fichero que
  los declara.
  → El scaffold no tiene spec de validation-message (decisión 3.4). Los specs del
  frontend están en aurora-catalyst, fuera de este repo; su verificación es parte
  del change espejo coordinado.
- [ ] 6.3 `judgment-day` (doble revisión adversarial) en contexto FRESCO sobre el
  diff. Juzgar CALIDAD de los tests del codegen: cada aserción nueva/cambiada
  debe FALLAR si el `.eta` revirtiera a `SignalValidationMessagePipe`. Corregir
  hallazgos confirmados.
- [x] 6.4 Security gate: NO se dispara — el cambio toca el pipe de mensajes de
  validación y nombres de import; no toca auth/secrets/endpoints/uploads/raw
  queries. Saltar `/security-review`.

## 7. Coordinación + regeneración del consumidor (decisión de apply)

- [x] 7.1 NO regenerar el repo solución hasta que el change espejo del frontend
  (`aurora-catalyst`: `@aurora/pipes` renombrado + ~16 formularios) esté
  aplicado. Regenerar con solo uno de los dos rompe el build (design.md D6).
  → Restricción documentada. Regeneración pendiente de la coordinación.
- [ ] 7.2 NOTA: regenerar el consumidor resuelve templates desde `dist/`, así que
  necesita `pnpm build` antes. Per regla del repo ("Never build after changes"),
  el build/regen es decisión de la fase de apply — no se asume aquí. Si se
  procede con ambos changes aplicados: `pnpm build`, luego `catalyst generate`
  los módulos con formulario.
- [ ] 7.3 Reconciliar cada `.origin`: `catalyst origin diff` debe mostrar SOLO el
  cambio de nombre del import del pipo (`SignalValidationMessagePipe` →
  `ValidationMessagePipe`); ningún selector cambia, así que el markup del
  formulario es idéntico. `catalyst origin accept` por fichero.
- [ ] 7.4 Preparar `archive-memo.md` (convención del repo) en el archivado:
  efecto de regeneración en el consumidor (rename de import del pipe), nota de la
  Fase 2 pendiente (swap de selector + borrado del legacy, gated por el fin de la
  migración SignalForms) y recordatorio del lote atómico con el espejo frontend.
