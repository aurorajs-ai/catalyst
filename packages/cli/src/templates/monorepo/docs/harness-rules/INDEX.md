# Harness Rules — Index

> Generado automáticamente. **No editar a mano**. Regenera con `pnpm hr:generate`.

- Generado: `1970-01-01T00:00:00.000Z`
- Reglas totales: **20**
  - Activas: 12
  - Derogadas: 8
  - Propuestas: 0
- Archivos: 12

## Catálogo

| ID | Título | BCs | Agregados | Estado | Severidad | Last updated | Archivo |
| -- | ------ | --- | --------- | ------ | --------- | ------------ | ------- |
| `HR-ACL-001` | Sin ACLs fake via as unknown as double cast |  |  | `derogated` | `blocking` | 2026-12-22 | [link](../../blueprint/harness-rules/types-acl.md) |
| `HR-ACL-002` | Sin ACLs fake via as unknown as double cast |  |  | `active` | `blocking` | 2026-12-22 | [link](../../blueprint/harness-rules/types-acl.md) |
| `HR-ARTIFACTS-001` | Un artefacto generado no se versiona sin puerta de deriva |  |  | `active` | `informational` | 2026-09-16 | [link](../../blueprint/harness-rules/generated-artifacts.md) |
| `HR-BARRELS-001` | Importar activos por barrel (módulo o sub-barrel público), no por deep-path |  |  | `derogated` | `informational` | 2026-10-18 | [link](../../blueprint/harness-rules/barrels.md) |
| `HR-BARRELS-002` | @bridges: el barrel de módulo expone contratos; los adapters van en su sub-barrel |  |  | `active` | `blocking` | 2026-10-18 | [link](../../blueprint/harness-rules/barrels.md) |
| `HR-BARRELS-003` | Importar activos por barrel (módulo o sub-barrel público), no por deep-path |  |  | `derogated` | `informational` | 2026-10-18 | [link](../../blueprint/harness-rules/barrels.md) |
| `HR-BARRELS-004` | Importar activos por barrel (módulo o sub-barrel público), no por deep-path |  |  | `derogated` | `informational` | 2026-10-18 | [link](../../blueprint/harness-rules/barrels.md) |
| `HR-BARRELS-005` | Importar activos por barrel (módulo o sub-barrel público), no por deep-path |  |  | `active` | `informational` | 2026-10-18 | [link](../../blueprint/harness-rules/barrels.md) |
| `HR-BRIDGES-001` | Cross-BC ports y adapters viven en @bridges/ |  |  | `derogated` | `blocking` | 2026-11-03 | [link](../../blueprint/harness-rules/bridges.md) |
| `HR-BRIDGES-002` | Cross-BC ports y adapters viven en @bridges/, con relaciones de persistencia nombradas |  |  | `derogated` | `blocking` | 2026-11-03 | [link](../../blueprint/harness-rules/bridges.md) |
| `HR-BRIDGES-003` | Cross-BC ports y adapters viven en @bridges/, con relaciones de persistencia nombradas y adaptador del lado del paquete opcional |  |  | `derogated` | `blocking` | 2026-11-03 | [link](../../blueprint/harness-rules/bridges.md) |
| `HR-BRIDGES-004` | Cross-BC ports y adapters viven en @bridges/, con relaciones de persistencia nombradas en dos puntos de ensamblado y adaptador del lado del paquete opcional |  |  | `active` | `blocking` | 2026-11-03 | [link](../../blueprint/harness-rules/bridges.md) |
| `HR-CODEGEN-001` | Generated files son editables; .origin reconcilia |  |  | `active` | `blocking` | 2026-05-28 | [link](../../blueprint/harness-rules/generated-code.md) |
| `HR-DOCS-001` | Sin plantilla de regla en el README de orientación |  |  | `active` | `blocking` | 2026-09-10 | [link](../../blueprint/harness-rules/docs-location.md) |
| `HR-FLOWS-001` | Los flujos hand-written siguen barrel-and-spread + un único composite handler |  |  | `active` | `blocking` | 2026-05-29 | [link](../../blueprint/harness-rules/protocol-flows.md) |
| `HR-MODES-001` | Solution mode = YAGNI sobre el campo afectado |  |  | `derogated` | `informational` | 2026-05-28 | [link](../../blueprint/harness-rules/dev-modes.md) |
| `HR-MODGRAPH-001` | `AuthenticationModule` (y todo módulo en el barrel de `@aurora/decorators`) es HOJA |  |  | `active` | `blocking` | 2026-11-02 | [link](../../blueprint/harness-rules/module-graph.md) |
| `HR-MODULES-001` | Shadow Module Antipattern |  |  | `active` | `blocking` | 2026-05-29 | [link](../../blueprint/harness-rules/modules.md) |
| `HR-PERSISTENCE-001` | El delta de persistencia se computa con `Obj.diffAtomic`, nunca con `Obj.diff` |  |  | `active` | `blocking` | 2026-07-31 | [link](../../blueprint/harness-rules/persistence-integrity.md) |
| `HR-PORTS-001` | Default a ports/adapters para deps cross-layer @aurora ↔ app |  |  | `active` | `blocking` | 2026-05-28 | [link](../../blueprint/harness-rules/ports-adapters.md) |
