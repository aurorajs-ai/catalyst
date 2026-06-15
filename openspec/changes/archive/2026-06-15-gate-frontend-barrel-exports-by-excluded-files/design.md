# Design: gate-frontend-barrel-exports-by-excluded-files

## Context

`excludedFiles` es la lista (rutas relativas-al-repo completas) de ficheros que un
módulo NO debe generar. Vive en el schema como `excludedFiles?: string[]`
(`src/generator/domain/model.ts:275`) y se mantiene en sync con
`options.excludedFiles` en `buildOptions` (`src/generator/handlers/handler-utils.ts:73`).
Dentro de los `.eta` está disponible como `it.schema.excludedFiles`.

El generador respeta `excludedFiles` en DOS momentos distintos con DOS funciones
distintas:

1. **Gate de ESCRITURA de fichero** — `isFilePathAllowed`
   (`src/generator/utils/path-allowed.ts:173-225`). Decide si un fichero target se
   escribe. Compara con semántica `endsWith` (línea 186:
   `normalizedPath === excluded || normalizedPath.endsWith(excluded)`), así que casa
   un nombre/segmento contra una ruta completa. Lo usa `file-manager.ts`.

2. **Gate de EXPORT en barrels (backend)** — `isAllowPath`
   (`src/generator/domain/property-filters.ts:668-688`), que delega en
   `isPathAllowedByExclusions`. Lo invocan los barrels backend
   (`@app/__module_name__/index.ts.eta`, `@api/__module_name__/index.ts.eta`): cada
   línea de export está envuelta en `<% if (it.filters.isAllowPath(it.schema,
   operation, ...pathSegments)) { -%>`. Funciona con comparación EXACTA porque el
   backend SIEMPRE pasa los segmentos de ruta COMPLETOS (`'src', APP_CONTAINER, bc,
   mod, 'application', 'create', '<fichero>.ts'`), que reconstruyen la ruta completa
   y casan `===` contra la entrada de `excludedFiles`.

**El hueco.** Los barrels FRONTEND nunca adoptaron ningún gate de export. Reexportan
incondicionalmente (gateados, como mucho, por flags de forma como `isDialog` /
`supportsEmbed`). Cuando un fichero de feature o `<mod>.columns.ts` está en
`excludedFiles`, el generador NO lo escribe (gate de escritura), pero el barrel SÍ
lo reexporta → `import` colgante → **build roto** (TS2307).

**La asimetría de matching.** Dentro de los `.eta` frontend solo se conoce el NOMBRE
PELADO (`user-detail.component.ts`, `user.columns.ts`); las entradas de
`excludedFiles` son rutas completas
(`src/app/domains/admin/bounded-contexts/iam/user/features/user-detail.component.ts`).
El backend casa porque RECONSTRUYE la ruta completa con los `pathSegments`; el
frontend NO tiene esos segmentos a mano en el barrel. Necesita matching por SUFIJO.

## Goals / Non-Goals

**Goals:**

- Que los barrels frontend NO reexporten un fichero que está en `excludedFiles`,
  cerrando las dos roturas observadas (`features/index.ts`, `index.ts` del módulo).
- Exponer a los `.eta` un helper que case un nombre pelado contra `excludedFiles`
  con semántica `endsWith`.
- No tocar la semántica del gate de export backend (`isAllowPath`): cero riesgo de
  regresión en la emisión backend.
- Fijar el contrato en un requisito de `frontend-module-generator`.

**Non-Goals:**

- Gatear `data-access/index.ts.eta` ni los re-exports de directorio del `index.ts`
  del módulo (`export * from './features'` / `'./data-access'`): un barrel vacío es
  TS válido, no rompe el build, no hay rotura que cerrar (ver `proposal.md`).
- Mutar `isAllowPath` / `isPathAllowedByExclusions` a `endsWith`.
- Generalizar a otros barrels frontend no listados.

## Decisions

### D1 — Helper aditivo nuevo en `property-filters.ts`, con semántica `endsWith`

Se añade UNA función exportada en
`src/generator/domain/property-filters.ts` (junto a `isAllowPath`, ~línea 668), que
recibe el nombre pelado del fichero y la lista `excludedFiles`, y devuelve `true`
cuando NINGUNA entrada de `excludedFiles` termina en ese nombre.

**Firma propuesta** (nombre mecánico, la fase de apply puede afinarlo):

```ts
/**
 * Suffix-match a bare file name against the module's excludedFiles list.
 * Returns true when the file is NOT excluded (i.e. it SHALL be emitted /
 * re-exported). Mirrors the endsWith semantics of isFilePathAllowed, but takes a
 * bare file name (e.g. 'user-detail.component.ts') because frontend barrel
 * templates only know the bare name, not the full repo-relative path.
 *
 * Templates call: it.filters.isAllowFile('user-detail.component.ts', it.schema.excludedFiles)
 */
export function isAllowFile(
  fileName: string,
  excludedFiles?: string[],
): boolean {
  if (!excludedFiles || excludedFiles.length === 0) return true;
  return !excludedFiles.some(
    (excluded) => excluded === fileName || excluded.endsWith(`/${fileName}`),
  );
}
```

**Por qué `endsWith('/' + fileName)` y no `endsWith(fileName)` a secas:** anclar al
separador `/` evita un falso positivo de sufijo entre nombres donde uno es sufijo
textual del otro (p. ej. `list.component.ts` siendo sufijo de
`user-list.component.ts`). El caso `excluded === fileName` cubre la entrada que ya
es un nombre pelado. Esto es ligeramente MÁS estricto que el `endsWith` crudo de
`isFilePathAllowed`; la fase de apply debe verificar contra fixtures reales (D5) que
las entradas de `iam/user` casan. Si una fixture revela una entrada que no termina
en `/<fileName>`, se relaja a `endsWith(fileName)` — decisión mecánica de apply, no
de diseño.

**Wiring:** ninguno extra. `template-engine.ts` hace `import * as filters from
'../domain/property-filters.js'` y lo expone como `it.filters`, así que toda función
exportada del módulo queda disponible en los `.eta` automáticamente.

### D2 — Por qué NO mutar `isAllowPath` / `isPathAllowedByExclusions`

La alternativa "obvia" sería cambiar `isPathAllowedByExclusions` a usar `endsWith` y
reutilizarla en el frontend. Rechazada:

- `isAllowPath` es el gate de export de los barrels BACKEND
  (`@app`/`@api`/`__module_name__/index.ts.eta`), que invocan la función con
  comparación EXACTA reconstruyendo la ruta completa vía `pathSegments`.
- Cambiarla a `endsWith` ampliaría el conjunto de coincidencias para TODAS las
  llamadas backend existentes (decenas de `isAllowPath(...)` por barrel). Cualquier
  par de rutas donde una sea sufijo de otra pasaría a casar, arriesgando excluir
  exports backend que hoy se emiten — una regresión silenciosa y difícil de detectar.
- El gate de escritura `isFilePathAllowed` YA tiene la semántica `endsWith` correcta,
  pero su firma (ruta target completa + 5 parámetros de contexto) no encaja con lo
  que el barrel frontend tiene a mano (un nombre pelado).

Conclusión: helper ADITIVO. La semántica `endsWith` se DUPLICA deliberadamente
(es una línea), no se comparte mutando el gate exacto. Tradeoff explícito: una
pizca de duplicación a cambio de cero riesgo de regresión backend.

### D3 — Edición Eta de `features/index.ts.eta` (rotura #1)

El template hoy (verificado):

```eta
export { default as <%= modPascal %>ListComponent } from './<%= modKebab %>-list.component';
<% if (!isDialog) { -%>
export { default as <%= modPascal %>DetailComponent } from './<%= modKebab %>-detail.component';
<% } -%>
export * from './<%= modKebab %>-form.component';
<% if (supportsEmbed) { -%>
export * from './<%= modKebab %>-form-embed.component';
<% } -%>
export * from './<%= modKebab %>-list-actions-cell.component';
```

Cada línea de export se envuelve en un gate `<% if (it.filters.isAllowFile('<mod>-X.component.ts', it.schema.excludedFiles)) { -%>`,
COMBINADO con los flags de forma existentes (`isDialog`, `supportsEmbed`) mediante
`&&`. Forma objetivo (esquemática):

```eta
<% if (it.filters.isAllowFile(`${modKebab}-list.component.ts`, it.schema.excludedFiles)) { -%>
export { default as <%= modPascal %>ListComponent } from './<%= modKebab %>-list.component';
<% } -%>
<% if (!isDialog && it.filters.isAllowFile(`${modKebab}-detail.component.ts`, it.schema.excludedFiles)) { -%>
export { default as <%= modPascal %>DetailComponent } from './<%= modKebab %>-detail.component';
<% } -%>
<% if (it.filters.isAllowFile(`${modKebab}-form.component.ts`, it.schema.excludedFiles)) { -%>
export * from './<%= modKebab %>-form.component';
<% } -%>
<% if (supportsEmbed && it.filters.isAllowFile(`${modKebab}-form-embed.component.ts`, it.schema.excludedFiles)) { -%>
export * from './<%= modKebab %>-form-embed.component';
<% } -%>
<% if (it.filters.isAllowFile(`${modKebab}-list-actions-cell.component.ts`, it.schema.excludedFiles)) { -%>
export * from './<%= modKebab %>-list-actions-cell.component';
<% } -%>
```

Disciplina eta-templating: las líneas de control usan `<% ... -%>` (control-only,
trim del newline a la derecha) para no introducir líneas en blanco; las líneas de
output quedan intactas. Es el mismo patrón que ya usan las líneas `if (!isDialog)` /
`if (supportsEmbed)` actuales. Cero cambio de whitespace esperado.

Nota: el nombre del fichero se construye con backticks (template literal) porque
`modKebab` ya es una variable local del `.eta` (línea 1). Los `modKebab` y
`modPascal` ya existen; no se declaran nuevos.

### D4 — Edición Eta de `__module_name__/index.ts.eta` (rotura #2)

El template hoy (verificado, línea 7):

```eta
export * from './<%= it.fmt.toKebabCase(it.schema.moduleName) %>.columns';
```

Se envuelve SOLO esa línea en el gate del helper contra `<mod>.columns.ts`:

```eta
<% if (it.filters.isAllowFile(`${it.fmt.toKebabCase(it.schema.moduleName)}.columns.ts`, it.schema.excludedFiles)) { -%>
export * from './<%= it.fmt.toKebabCase(it.schema.moduleName) %>.columns';
<% } -%>
```

Las líneas 5-6 (`export * from './data-access'` y `export * from './features'`) NO
se tocan (Non-goals: un barrel vacío no rompe el build). Mismo patrón de trim
`<% ... -%>`.

### D5 — Verificación contra el módulo real `iam/user`

`iam/user` es el caso que motivó el change: tiene los ficheros de feature y
`user.columns.ts` en `excludedFiles`. Tras `pnpm build` y `catalyst generate`, los
barrels regenerados de `iam/user` NO deben contener las líneas de export de los
ficheros excluidos. Esta es la verificación de aceptación end-to-end (recogida en
`tasks.md`). El test unitario del helper (D1) es la red de seguridad de grano fino;
la regeneración de `iam/user` es la validación de integración.

## Affected code (mapa verificado file:line)

- `src/templates/codegen/frontend/module/__module_name__/features/index.ts.eta`
  — target #1 (las 5 líneas de export; gate combinado con flags de forma).
- `src/templates/codegen/frontend/module/__module_name__/index.ts.eta:7`
  — target #2 (línea `export * from './<mod>.columns'`).
- `src/generator/domain/property-filters.ts:668-688` (`isAllowPath`, comparación
  exacta) — el helper nuevo se añade junto a esta función; NO se muta.
- `src/generator/utils/path-allowed.ts:173-225` (`isFilePathAllowed`, `endsWith`)
  — semántica de referencia que el helper espeja (no se modifica).
- `src/generator/domain/model.ts:275` (`excludedFiles?: string[]`) — tipo del campo.
- `src/generator/handlers/handler-utils.ts:73` — mantiene `schema.excludedFiles` en
  sync con `options.excludedFiles` (contexto).
- `src/generator/handlers/front.handler.ts:272-336` (`generateModuleFiles`) — ya
  muta `excludedFiles` en los casos dialog/embed (contexto; NO se edita).
- `src/generator/engine/template-engine.ts:14,86` — `import * as filters` →
  `it.filters`; confirma que añadir una función exportada la expone en los `.eta`
  sin wiring extra.
- Patrón de referencia backend (NO se edita): cada export gateado por
  `it.filters.isAllowPath` en
  `src/templates/codegen/backend/@app/__module_name__/index.ts.eta` y
  `.../@api/__module_name__/index.ts.eta`.

## Risks / Trade-offs

- **[Falso positivo/negativo de sufijo en el matching]** → mitigado anclando al
  separador (`endsWith('/' + fileName)`, D1) y verificando contra las entradas
  reales de `iam/user` (D5). El test unitario del helper cubre ambos extremos
  (nombre que SÍ está excluido → omitido; nombre que NO está → emitido).
- **[Duplicación de la semántica `endsWith`]** → aceptada deliberadamente (D2) a
  cambio de cero riesgo de regresión en el gate de export backend.
- **[Whitespace en los `.eta`]** → mitigado usando el mismo patrón de trim
  `<% ... -%>` que las líneas de control ya existentes; los tests de render del
  codegen, si existen para estos barrels, afloran cualquier regresión en el diff.
- **[`pnpm build` necesario para el smoke de regeneración]** → los tests unitarios
  del helper corren desde `src/` sin build; regenerar `iam/user` necesita `dist/`
  (templates copiados a `dist/templates/`). Per regla del repo ("Never build after
  changes"), el build/regen es decisión de la fase de apply — marcado como nota de
  tarea, no se asume aquí.

## Migration Plan

1. **Rojo:** test unitario del helper `isAllowFile` (Mocha + Chai) — casos:
   sin `excludedFiles` → `true`; nombre presente en `excludedFiles` (como ruta
   completa) → `false`; nombre ausente → `true`; nombre que es sufijo textual de
   otra entrada pero NO el fichero → `true` (no falso positivo). Verlo fallar.
2. **Verde:** implementar `isAllowFile` en `property-filters.ts`. Test en verde.
3. **Template #1:** gatear las 5 líneas de export en `features/index.ts.eta`
   combinando con los flags `isDialog`/`supportsEmbed`.
4. **Template #2:** gatear la línea `<mod>.columns` en `__module_name__/index.ts.eta`.
5. **Build + regen (decisión de apply):** `pnpm build`, luego `catalyst generate
   iam/user`; verificar que los barrels no contienen las líneas excluidas y el
   módulo compila. Reconciliar `.origin`.
6. **Spec:** aplicar el delta de `frontend-module-generator`.
7. **Verificación (Medium):** `/code-review` en contexto fresco sobre el diff;
   `pnpm test` (Mocha) verde.

Rollback: revertir el helper de `property-filters.ts` y desenvolver los gates en
los dos `.eta`. Como ningún barrel ya regenerado cambiaría de semántica de export
para módulos SIN `excludedFiles` (el helper devuelve `true` cuando la lista está
vacía), los módulos no afectados son idénticos antes y después.

## Open Questions

(ninguna — el alcance (dos roturas, no generalizar) lo fijó el usuario; la decisión
de helper aditivo vs mutar el existente está resuelta en D2; la semántica de
matching en D1, a verificar mecánicamente contra `iam/user` en apply.)
