---
id: T-63
title: >-
  Hacer que el generador deje de emitir imports de barrel raíz para relaciones
  de field-schema
status: Done
assignee: []
created_date: '2026-09-11 11:12'
updated_date: '2026-09-13 10:22'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'bc:cli'
milestone: m-1
dependencies: []
references:
  - T-54
  - 'https://github.com/avvale/aurora-catalyst/pull/169'
priority: medium
type: chore
ordinal: 56500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
El generador emite cada relación cross-module en un field-schema como un import desde el barrel RAÍZ del módulo destino. Un barrel de módulo se ejecuta entero en tiempo de ejecución, así que dos módulos que se relacionan entre sí cierran un ciclo barrel-a-barrel en el grafo de módulos de NestJS — el fallo que HR-MODGRAPH-001 y HR-BARRELS-002 existen para prevenir.

EL EMISOR. `packages/cli/src/generator/domain/property-mappers.ts:709`, dentro de `buildFieldSchemaImports`, construye el especificador como `@app/${entry.targetModulePath}`. La plantilla `.eta` solo esparce (spread) el resultado (`buildFieldSchemaImports(entries)` en `importsArray`), así que la decisión vive en esa única línea, no en la plantilla.

MEDIDO en un main limpio, 2026-09-11: 54 de los 73 ficheros `*.field-schema.ts` bajo `backend/src` llevan al menos un import de este tipo. Los destinos más densos son `@app/iam/account` (16 importadores), `@app/biller/customer` (6), y `@app/o-auth/client`, `@app/iam/tenant`, `@app/iam/role`, `@app/biller/device`, `@app/biller/billing-run`, `@app/business-partner-portal/business-partner` (5 cada uno).

QUÉ YA ES SEGURO Y QUÉ NO. La referencia de VALOR ya es lazy — la plantilla emite `target: () => <Aggregate>FieldSchema`, un thunk, así que nada se desreferencia en tiempo de evaluación del módulo. El problema es solo el ESPECIFICADOR del import: nombrar el barrel raíz arrastra los servicios de aplicación e infraestructura de ese módulo al grafo del importador, cosa que un especificador más estrecho no haría. No "arreglar" el thunk; es correcto tal como está.

EL ENFOQUE ESTÁ ABIERTO — por eso la tarea es `path:sdd`. Al menos tres diseños merecen comparación antes de elegir uno:
- emitir el sub-barrel `domain` del módulo (`@app/<module>/domain`), que hoy exporta el field-schema y los tipos del módulo y parece ligero en efectos secundarios;
- emitir el fichero de field-schema por deep path, que es lo más estrecho pero es exactamente la forma que HR-BARRELS-004 reporta;
- reestructurar dónde viven los field schemas, de modo que ningún barrel de módulo tenga que llevar uno nunca.
Gane el que gane, verificar que se sostiene para CADA módulo: un diseño que asuma que existe un `domain/index.ts`, o que este exporta el field-schema, debe comprobarse contra los 73, no solo contra los dos que motivaron la tarea.

RADIO DE IMPACTO. Esto cambia lo que el generador emite para cada bounded context, así que es un cambio del contrato de generación: el siguiente `catalyst generate` reescribe los 54 ficheros. Regenerar e inspeccionar el diff antes de proponer el merge.

DOS RESTRICCIONES DURAS SOBRE EL DISPATCH, ambas medidas:
- `packages/cli/src/templates/` está RECHAZADO en los dos carriles (`MIRROR_OUTPUT_PREFIX` de `close.ts`) — es la salida regenerada propia del packager. Si el diseño elegido necesita un edit de `.eta`, el trabajo no se puede despachar en absoluto y pertenece a una sesión interactiva.
- `packages/cli/` fuera de ese prefijo está en la lista blanda: se admite, y el close marca su pull request como `harness-review` para que una persona la lea.
Notar también que `packages/cli` deliberadamente NO es miembro del workspace, así que `pnpm --filter` no encuentra nada ahí.

POR QUÉ IMPORTA AHORA. T-54 documenta ~20 imports por deep path del backend como excepciones permanentes precisamente porque este ciclo hace insegura la forma de barrel. Esas excepciones existen para sortear este defecto. Arreglarlo aquí es lo que permitiría retirarlas.

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/generator/domain/property-mappers.ts

RESTO DE T-54. Un comentario todavía cita el HR-BARRELS-003 derogado: `backend/src/@config/drizzle/aurora-field-schemas.ts:21`. El worker de T-54 lo dejó deliberadamente — el fichero está fuera del alcance declarado de esa tarea. Describe justo la convención que esta tarea cambia (`@app/<bc>/<module>`, la forma de barrel raíz que emite el generador), así que actualizarlo aquí, con el especificador que el diseño elegido determine.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 buildFieldSchemaImports ya no emite un barrel raíz de módulo para un destino de relación; el especificador elegido está justificado frente a los dos diseños rechazados
- [x] #2 El diseño se verifica contra los 73 ficheros de field-schema, no solo contra los que motivaron la tarea; cualquier módulo que no pueda satisfacerlo se nombra junto con su razón
- [x] #3 Tras una regeneración completa, ningún import de field-schema generado abre una arista barrel-a-barrel entre dos módulos que se relacionan entre sí (verificado con grep sobre la salida regenerada)
- [x] #4 pnpm cli:test pasa, y el diff de la regeneración sobre backend/src se revisa fichero por fichero antes de la PR
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia de los AC (2026-09-13, sesión interactiva, rama task/T-63):

AC #1: `packages/cli/src/generator/domain/property-mappers.ts:709` emite `@app/<modulePath>/domain`; `code-writer.ts:1803` (registro masked-property) emite el mismo especificador. Justificación frente a los diseños rechazados (deep path del field-schema = forma que reporta HR-BARRELS-004; reubicar los field schemas = artefacto nuevo) en `openspec/changes/emit-domain-sub-barrel-for-field-schema-relations/design.md` D1.

AC #2: 76 `domain/index.ts` bajo backend/src/@app, 73 exportan su field-schema, ninguno importa fuera de `./`; los 47 destinos de relación en uso lo cumplen. Medido por el verificador de conformidad en contexto fresco. Ningún módulo queda fuera. Excepciones que permanecen (mecanismo distinto, ciclo de repositorio de business-partner-portal): 3 hallazgos HR-BARRELS-004 en `business-partner-portal-iam-provisioning.service*` (2 previos + 1 nuevo, comentado).

AC #3: `grep -rn "FieldSchema } from '@app/" backend/src --include='*.field-schema.ts' | grep -v "/domain'" | wc -l` = 0; con `/domain` = 111 (54 ficheros). `pnpm hr:lint-barrels`: hallazgos a mano en backend 22 → 3; los 8 generados de billing-run desaparecen; 0 hallazgos nuevos.

AC #4: `pnpm cli:test` 2623 en verde (2622 base + el test de invariante). Diff de regeneración revisado fichero a fichero: `git diff --numstat origin/main -- 'backend/src/@app/**/*.field-schema.ts'` = 54 filas con adiciones = eliminaciones; único hunk no-import declarado (`business-partner meta: json → jsonb`, coincide con el YAML). Backend 2241/2241, contratos 27/27, sonda de arranque `app.e2e` en verde tras migrar 951 ficheros a la forma hoja intra-módulo que el generador emite desde 41d54a9b5 (design D7).

Verificación: conformidad de spec (opus, solo lectura) + judgment-day (dos jueces, una ronda de corrección F1–F7, rejuicio acotado en verde). Espejo del packager regenerado (339 ficheros).
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-13 10:22
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
