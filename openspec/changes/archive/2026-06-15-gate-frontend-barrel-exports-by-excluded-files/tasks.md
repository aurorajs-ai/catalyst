# Tasks: gate-frontend-barrel-exports-by-excluded-files

Quality tier: **Medium** (cambio de framework: helper puro nuevo + dos ediciones de
template dentro de la arquitectura existente). TDD OBLIGATORIO para el helper (es una
función pura). Test runner: Mocha + Chai. Suite acotada:
`pnpm exec mocha --forbid-only "test/<path>"`. Verification gate: `/code-review`
(una pasada, contexto fresco).

> Build note (implementer): tras editar `src/templates/**` o `src/generator/**`,
> `pnpm build` es necesario para que `dist/` refleje los cambios (los templates se
> copian a `dist/templates/`). Per regla del repo ("Never build after changes"), el
> build/regen es decisión de esta fase de apply, no se asume en la propuesta. Los
> tests unitarios del helper corren desde `src/` SIN build.

## 1. Rojo — test unitario del helper (TDD ACTIVO)

Escribe el test en ROJO primero, velo fallar, LUEGO implementa el helper. No
escribas la implementación antes de tener un test rojo.

- [x] 1.1 Crear el test del helper `isAllowFile` (ubicación espejo de la suite
  existente de `property-filters` / `path-allowed`; localizar con
  `rg -l "isAllowPath|isFilePathAllowed|path-allowed" test/`). Casos mínimos:
  - sin `excludedFiles` (`undefined` y `[]`) → `true` (se emite).
  - nombre presente en `excludedFiles` como ruta completa relativa-al-repo
    (`'src/app/domains/admin/bounded-contexts/iam/user/features/user-detail.component.ts'`
    vs `'user-detail.component.ts'`) → `false` (NO se emite).
  - nombre ausente de `excludedFiles` → `true`.
  - nombre que es sufijo TEXTUAL de otra entrada pero NO el fichero buscado
    (`'list.component.ts'` cuando solo `.../user-list.component.ts` está excluido)
    → `true` (no falso positivo; valida el anclaje al separador `/`).
  - `<mod>.columns.ts` excluido (`'.../iam/user/user.columns.ts'` vs
    `'user.columns.ts'`) → `false`.
  RED hasta implementar el helper.

## 2. Verde — implementar el helper

- [x] 2.1 Implementar `isAllowFile(fileName, excludedFiles?)` en
  `src/generator/domain/property-filters.ts`, junto a `isAllowPath` (~línea 668),
  con semántica `endsWith` anclada al separador (`excluded === fileName ||
  excluded.endsWith('/' + fileName)`) — ver `design.md` D1. Devuelve `true` cuando
  el fichero NO está excluido. Exportar la función (queda en `it.filters`
  automáticamente vía `import * as filters` en `template-engine.ts`). Tests 1.1
  verdes. Si una fixture de `iam/user` revela una entrada que no termina en
  `/<fileName>`, relajar a `endsWith(fileName)` (decisión mecánica, documentar).
- [x] 2.2 NO mutar `isAllowPath` ni `isPathAllowedByExclusions`
  (`property-filters.ts` / `path-allowed.ts`). Confirmar que su comparación exacta
  queda intacta (gate de export backend), ver `design.md` D2.

## 3. Wire template #1 — `features/index.ts.eta`

- [x] 3.1 EDIT
  `src/templates/codegen/frontend/module/__module_name__/features/index.ts.eta`:
  envolver CADA una de las 5 líneas de export (list, detail, form, form-embed,
  list-actions-cell) en un gate
  `<% if (it.filters.isAllowFile(\`${modKebab}-<suffix>.component.ts\`, it.schema.excludedFiles)) { -%>`,
  COMBINANDO con los flags de forma existentes mediante `&&`:
  - list → `\`${modKebab}-list.component.ts\``
  - detail → `!isDialog && isAllowFile(\`${modKebab}-detail.component.ts\`, ...)`
  - form → `\`${modKebab}-form.component.ts\``
  - form-embed → `supportsEmbed && isAllowFile(\`${modKebab}-form-embed.component.ts\`, ...)`
  - list-actions-cell → `\`${modKebab}-list-actions-cell.component.ts\``
  Disciplina eta-templating: control-only lines con `<% ... -%>` (mismo patrón que
  los `if (!isDialog)` / `if (supportsEmbed)` actuales); NO introducir líneas en
  blanco. `modKebab`/`modPascal` ya existen como locales (líneas 1-2); no declarar
  nuevos. Ver `design.md` D3.

## 4. Wire template #2 — `__module_name__/index.ts.eta`

- [x] 4.1 EDIT
  `src/templates/codegen/frontend/module/__module_name__/index.ts.eta` (línea 7):
  envolver SOLO la línea `export * from './<mod>.columns'` en
  `<% if (it.filters.isAllowFile(\`${it.fmt.toKebabCase(it.schema.moduleName)}.columns.ts\`, it.schema.excludedFiles)) { -%> ... <% } -%>`.
  NO tocar las líneas 5-6 (`export * from './data-access'`, `export * from
  './features'`) — fuera de alcance (Non-goals). Ver `design.md` D4.

## 5. Build + regeneración de verificación (decisión de apply)

- [ ] 5.1 `pnpm build` (copia `src/templates` → `dist/templates`). Necesario para
  que el `catalyst generate` siguiente resuelva los templates editados.
- [ ] 5.2 Regenerar el módulo real `iam/user` (tiene los features y `user.columns.ts`
  en `excludedFiles`). Verificar que:
  - `features/index.ts` NO contiene las líneas de export de los ficheros excluidos
    (detail, form, list, list-actions-cell según su `excludedFiles`).
  - `index.ts` del módulo NO contiene `export * from './user.columns'`.
  - el módulo COMPILA (no quedan `import`/`export` colgantes, TS2307).
- [ ] 5.3 Reconciliar `.origin` de `iam/user`: `catalyst origin diff` debe mostrar
  SOLO la eliminación de las líneas de export colgantes; `catalyst origin accept`
  por fichero.

## 6. Spec sync

- [x] 6.1 Aplicar el delta `specs/frontend-module-generator/spec.md` (un requisito
  AÑADIDO: la emisión de barrels frontend omite exports de ficheros en
  `excludedFiles`) sobre el spec vivo
  `openspec/specs/frontend-module-generator/spec.md`. Insertarlo junto a los
  requisitos de barrel existentes (Module barrel + features barrel, ~líneas
  3403-3443). Respetar el formato OpenSpec: SHALL/MUST en la PRIMERA línea del
  cuerpo de cada requisito.

## 7. Verify + verification gate (Medium)

- [x] 7.1 `pnpm test` verde (Mocha + lint vía `posttest`). Cero regresiones en las
  suites de render del codegen de barrels frontend; si alguna asume emisión
  incondicional, ajustarla para reflejar el gate por `excludedFiles`.
- [x] 7.2 `/code-review` (una pasada, contexto fresco) sobre el diff. Juzgar CALIDAD
  del test del helper: cada aserción debe FALLAR si el helper revirtiera a emisión
  incondicional / matching incorrecto (p. ej. un test que devuelva `true` siempre
  es tautológico → hallazgo a corregir). Corregir hallazgos confirmados.
- [ ] 7.3 Security gate: NO se dispara — el cambio toca emisión de barrels y un
  helper de matching de rutas; no toca auth/secrets/endpoints/raw queries.
  Saltar `/security-review`.
