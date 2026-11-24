## Why

El generador de `*.field-schema.ts` de aurora-catalyst-cli hoy emite sólo entries scalar (los `aggregateProperties` con `type` distinto de `relationship`). Las relaciones declaradas en el YAML (`type: relationship` con `relationship.type: one-to-one|one-to-many|many-to-one|many-to-many`) no se traducen a entries del `FieldSchema`. Esto deja el pipeline declarativo del core sin información sobre qué keys del record son entidades anidadas — causa raíz del agujero P0 de seguridad documentado en `ROADMAP.md` SPEC-07 (fuga de hashes de password al hacer `include` de una relación con `password`).

El change upstream en `@aurorajs.dev/core-back` (capability `schema-pipeline`, change `recursive-schema-pipeline`) añade al contrato de `FieldSchema` una variante `{ type: 'relation', cardinality, target }` que dispara recursión automática en `formatRecord` y `sanitizeRecord`. Ese contrato sólo aporta valor cuando los schemas generados por este CLI lo usan. Este change cierra esa dependencia.

Sin este change, el fix de seguridad queda disponible pero inactivo: todos los proyectos aurora-catalyst que regeneren con el CLI viejo seguirán filtrando hashes y saltándose la validación de sub-payloads anidados.

## What Changes

- Extender el generador de `*.field-schema.ts` (refactor: la discriminación YAML→entries se mueve a un helper TS `buildFieldSchemaEntries()` en `property-mappers.ts`; la plantilla `.eta` itera sobre el resultado y sólo serializa).
- **Shape 1 — FK escalar con bloque `relationship`** (property cuyo `type` NO es `'relationship'` pero declara `relationship`): emitir DOS entries:
  - La entry scalar existente (el FK, p. ej. `{ name: 'clientId', type: 'id', ... }`) — sin cambios.
  - Una entry adicional de relación: `{ name: 'client', type: 'relation', cardinality: 'one', target: () => OAuthClientFieldSchema }`.
  Cubre `many-to-one` (dominante) Y `one-to-one` owning-side (caso híbrido con FK escalar + alias cargado — 5 ocurrencias reales en el monorepo: `IamUser.accountId`, `OAuthRefreshToken.accessTokenId`, etc.). Cardinalidad derivada: ambas → `'one'`. `one-to-many` y `many-to-many` con FK escalar son YAML inválido → error del generador.
  El `name` de la entry de relación viene de `relationship.field`. Cuando `field` no existe en el YAML, usar el nombre del property actual sin el sufijo `Id` (fallback convencional).
- **Shape 2 — relaciones dedicadas** (`type: 'relationship'`, sin FK escalar asociado): emitir UNA entry de relación con `name` = nombre del property:
  - `one-to-one` inverse side → `cardinality: 'one'`.
  - `one-to-many` → `cardinality: 'many'`.
  - `many-to-many` → `cardinality: 'many'`.
  - `many-to-one` en shape 2 → YAML inválido (la "owning side" siempre tiene FK escalar) → error.
- **Resolución de imports**: el fichero generado importa cada `<Target>FieldSchema` desde `@app/<modulePath>` (convención "closest-to-root": se usa el barrel top-level del módulo, no el sub-barrel `/domain`). Los imports SHALL ser `import` normal de TS (no `import type`, porque el thunk necesita la referencia runtime). Los imports se deduplican con `it.gen.importManager()`. El thunk `() => TargetFieldSchema` difiere la evaluación, rompiendo ciclos de carga de módulo si ambos lados declaran el otro.
- **Pivot**: las relaciones `many-to-many` exponen un bloque `relationship.pivot` con `aggregateProperties` propios. Este change NO emite entry `relation` hacia el pivot en el schema del aggregate padre (la recursión upstream queda out-of-scope para pivots). El fichero `*.field-schema.ts` del propio pivot SÍ se genera normalmente como cualquier otro módulo — sus propias entries `relation` hacia `IamRole` y `IamAccount` se emiten según shape 1.
- **Bump peer / dependencia**: actualizar la dependencia a `@aurorajs.dev/core-back` al minor nuevo que incluye el pipeline recursivo. Sin esa versión instalada en el proyecto consumidor, las entries `relation` se ignorarían silenciosamente (no hay `typeHandlers['relation']`, pero el loop tampoco recursa) — el fix no aplica.
- **Smoke regeneration**: regenerar todos los YAMLs en `blueprint/iam/`, `blueprint/kitchen-sink/` y el resto del monorepo como prueba end-to-end. Los ficheros `*.field-schema.ts` resultantes SHALL compilar sin errores TS y SHALL incluir las nuevas entries exactamente según el mapping.
- **Tests del generator**: tests unitarios sobre el code-path que transforma `aggregateProperties` a entries del schema, cubriendo las 4 cardinalidades + ausencia de relación + presencia/ausencia de `relationship.field`.
- **Documentación**: entrada en `ROADMAP.md` marcando SPEC-07 como "completo tras landing del change upstream + este change". Nota en la plantilla `.eta` sobre el contrato.

## Capabilities

### New Capabilities

- `field-schema-generator`: Contrato del code generator que emite `*.field-schema.ts` desde los `*.aurora.yaml`. Define cómo cada `aggregateProperty` scalar se traduce a entry scalar, cómo cada bloque `relationship` se traduce a entry(s) `relation` según cardinalidad del YAML, la resolución de imports entre schemas hermanos, el uso de thunk para romper ciclos, y la exclusión del pivot.

## Impact

- **Código afectado**:
  - Plantilla `src/templates/codegen/backend/@app/__module_name__/domain/__bounded_context_name__-__module_name__.field-schema.ts.eta`.
  - Nuevo helper `buildFieldSchemaEntries(properties): FieldSchemaEntry[]` en `src/generator/domain/property-mappers.ts` (encapsula la discriminación shape-1/shape-2 + fallback `Id` + detección de colisiones + errores por YAML inválido).
  - Nuevo helper `buildFieldSchemaImports(entries): ImportStatement[]` que alimenta `it.gen.importManager()` desde la `.eta` (dedup + sort de imports `@app/<modulePath>`).
  - `package.json` del CLI: bump de peerDependency / dependency de `@aurorajs.dev/core-back`.
  - `ROADMAP.md`: cerrar SPEC-07.
- **Output de consumers**: tras ejecutar `catalyst generate` post-update, TODOS los `*.field-schema.ts` en proyectos consumidores se regeneran con las entries nuevas. Los ficheros marcados como modificados a mano tendrán `.origin` generado (flujo estándar). Los no modificados se sobreescriben limpiamente.
- **Backward compat del CLI**: la regeneración produce cambios diff sólo en ficheros `*.field-schema.ts`. Ningún otro generated output cambia. Consumidores que no regeneren siguen funcionando con el pipeline legacy (sin recursión) — pierden el fix pero no se rompen.
- **Versionado del CLI**: minor bump (añade capacidad, no cambia API externa). Documentar en CHANGELOG que el fix P0 de seguridad se activa sólo tras `catalyst generate` + deploy.
- **Riesgos**:
  - **Ciclos de import en los schemas generados** (A importa B y B importa A). Mitigación: thunk `() => TargetFieldSchema` difiere la evaluación; los imports top-level siguen siendo circulares en el grafo de módulos, pero Node/bundlers lo toleran porque cada `target()` se invoca tras el bootstrap.
  - **`relationship.field` ausente en many-to-one legacy YAMLs**. Revisar todos los YAMLs del monorepo; si alguno carece del alias, definir convención (quitar sufijo `Id`) y documentarla en el generador. Si hay casos ambiguos, fallar la generación con error descriptivo en vez de emitir entry inválida.
  - **Módulos con excludedOperations o excludedFiles** que afecten al `*.field-schema.ts`. El fichero de schema NO es uno de los candidatos a exclusión estándar — confirmar que sigue generándose siempre.
  - **Alias de asociación en cascada** (p. ej. `belongsTo` con alias custom distinto del `field` del YAML): fuera del control del CLI porque el YAML es fuente de verdad; el `field` del YAML es autoritativo.
- **Rollback**: revertir el bump del CLI. Proyectos regenerados con la versión nueva mantienen sus `*.field-schema.ts` con entries `relation` — si vuelven al CLI viejo y regeneran, esas entries se pierden del output (el CLI viejo no las emite). Durante esa ventana seguirían funcionando en runtime mientras no se regenere el fichero.
