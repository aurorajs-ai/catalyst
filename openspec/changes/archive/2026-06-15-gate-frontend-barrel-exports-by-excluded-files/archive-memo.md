# Archive memo — gate-frontend-barrel-exports-by-excluded-files (CLI)

Archivado el 2026-06-15.

## Qué se entregó

1. **Helper puro `isAllowFile`** — nueva función exportada en
   `src/generator/domain/property-filters.ts` (junto a `isAllowPath`). Recibe el
   nombre pelado del fichero y la lista `excludedFiles` del módulo; devuelve `true`
   cuando el fichero NO está excluido. Usa semántica `endsWith` anclada al separador
   (`excluded === fileName || excluded.endsWith('/' + fileName)`) para evitar falsos
   positivos entre nombres que son sufijo textual de otros. Disponible en los `.eta`
   automáticamente vía `it.filters` (el `template-engine.ts` hace `import * as filters`
   sobre el módulo entero).

2. **Gate en `features/index.ts.eta`** — cada una de las 5 líneas de export (list,
   detail, form, form-embed, list-actions-cell) envuelta en
   `<% if (it.filters.isAllowFile(`${modKebab}-<suffix>.component.ts`, it.schema.excludedFiles)) { -%>`,
   combinado con los flags de forma existentes (`isDialog`, `supportsEmbed`) mediante `&&`.
   Un fichero excluido no genera línea de export en el barrel de features.

3. **Gate en `__module_name__/index.ts.eta` línea 7** — la línea
   `export * from './<mod>.columns'` envuelta en el mismo helper contra
   `<mod>.columns.ts`. Las líneas de re-export de directorio
   (`export * from './data-access'` y `export * from './features'`) no se tocan
   (out of scope: un barrel vacío es TypeScript válido).

## Nota de migración (regeneración en repo solución)

Cualquier módulo frontend regenerado después de este change cuyo `*.aurora.yaml`
lista ficheros de feature (`*-detail.component.ts`, `*-form.component.ts`,
`*-list.component.ts`, `*-list-actions-cell.component.ts`) o `<mod>.columns.ts`
en `excludedFiles` obtendrá barrels que OMITEN esas líneas de export. Los módulos
SIN `excludedFiles` son byte-idénticos a antes (el helper devuelve `true` cuando la
lista está vacía o ausente — comportamiento fail-open).

## Follow-up pendiente (consumer repo)

**El módulo `iam/user` en `aurora-catalyst` (frontend) aún tiene barrels rotos**
hasta que se reconstruya este CLI y se ejecute `catalyst generate iam/user` allí.
Esa regeneración más la reconciliación `.origin` (tarea 5 de `tasks.md`) es la
prueba de integración end-to-end (design D5) que queda pendiente en el consumer repo.
Pasos esperados:

1. Publicar / instalar el CLI actualizado en `aurora-catalyst`.
2. `catalyst generate iam/user` — regenera los barrels sin las líneas colgantes.
3. `catalyst origin diff` — el diff SOLO muestra eliminación de las líneas de export
   de los ficheros excluidos.
4. `catalyst origin accept` por fichero.
5. Verificar que el módulo compila (no quedan TS2307 por imports/exports colgantes).

## Nota operativa

La CLI de `openspec` no estaba instalada en el entorno; este change se creó y
archivó a mano espejando la estructura de los changes existentes.

## Corrección (follow-up, mismo día 2026-06-15)

El D-note original de este change asumía que "un barrel vacío es TypeScript válido"
para justificar que `export * from './features'` y `export * from './data-access'` en
el barrel de módulo (`index.ts`) permanecieran sin gate. Esa afirmación era correcta
para ESOS dos re-exports de directorio en `index.ts`, pero era **incorrecta** aplicada
al propio fichero `features/index.ts` cuando todos sus exports quedan suprimidos por
el gate de `excludedFiles`.

Un fichero `.ts` sin ninguna sentencia `import` ni `export` no es un módulo ES: es un
script global (`isolatedModules` TS1208). Cuando `export * from './features'` en el
barrel padre encuentra ese fichero, TypeScript lanza error de compilación.

**Corrección aplicada:** `features/index.ts.eta` fue refactorizado para acumular las
líneas de export en un array JS en el preámbulo `<%_ _%>` y, si el array queda vacío
(todos los componentes excluidos), empujar `'export {};'` como marcador canónico de
módulo ES vacío antes de emitir. Los módulos sin `excludedFiles` siguen siendo
byte-idénticos a antes (el array se puebla íntegro y no se empuja `export {};`).

El escenario fue añadido como requisito formal en
`openspec/specs/frontend-module-generator/spec.md` (sección "Scenario: features barrel
emits export {}; when every feature component is excluded").
