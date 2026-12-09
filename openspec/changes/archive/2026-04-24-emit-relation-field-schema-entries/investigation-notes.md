# Investigation Notes

Captura de los hallazgos de la fase 1.x (investigación previa). Este fichero sostiene las decisiones del `design.md` y preserva la evidencia para revisiones futuras.

## 1.1 — Template path

**Confirmado:**

```
src/templates/codegen/backend/@app/__module_name__/domain/
  __bounded_context_name__-__module_name__.field-schema.ts.eta
```

Referencia bundled (sin templating) en:
```
src/templates/backend/packages/iam/src/@app/iam/tag/domain/iam-tag.field-schema.ts
```

## 1.2 — Estado actual del mapping

**Hoy**: 100% inline en la `.eta`. Opera directo sobre `it.schema.aggregateProperties`. Skip rules hardcoded: `autoIncrement`, `one-to-many`, `many-to-many`, `one-to-one` sin `field`.

**Decisión (Decisión 8 del design)**: refactor a helper TS puro `buildFieldSchemaEntries()` en `src/generator/domain/property-mappers.ts`, siguiendo la convención de los siblings (`getGraphqlType`, `getJavascriptType`, `getDtoType`).

**Infraestructura aprovechable**:
- `importManager` (en `src/generator/utils/code-gen.ts`) — dedup/sort estándar del repo, inyectado como `it.gen.importManager` en toda `.eta`.
- `Property` y `PropertyRelationship` types en `src/generator/domain/model.ts` — ya exponen `field`, `aggregateName`, `modulePath`, `pivot`, `type`, etc.

## 1.3 — Auditoría de YAMLs

Script `/tmp/aurora-yaml-audit.mjs` (reproducible; no commiteado).
Corpus: `/Users/carlos/Projects/aurora/aurora/blueprint/` — 63 `*.aurora.yaml`.

### Resumen cuantitativo

| Categoría | Cuenta |
|---|---:|
| **Shape 1** (FK escalar con `relationship`) | 62 |
|   └─ con `field` explícito | 57 |
|   └─ sin `field`, termina en `Id` (fallback aplicaría) | 0 |
|   └─ sin `field`, no termina en `Id` (error) | 0 |
| **Shape 2** (`type: relationship`) | 24 |
|   └─ `one-to-one` | 2 |
|   └─ `one-to-many` | 12 |
|   └─ `many-to-many` | 10 |
| **Pivots** (many-to-many con `pivot`) | 10 |
| **Colisiones potenciales** | 0 |
| **Anomalías** (shape híbrida no documentada en design original) | 5 |

### Shape híbrida descubierta: one-to-one con FK escalar (owning side)

Estos 5 YAMLs declaran `type: id` + `relationship.type: one-to-one`. Ni shape 1 (esperaba many-to-one) ni shape 2 (esperaba `type: relationship`) los cubrían tal como el design original estaba escrito. El template `.eta` actual sí los emite correctamente (continúa la emisión scalar y no los skippea porque tienen `field`), pero el design no los documentaba.

| File | Aggregate | Property | Target |
|---|---|---|---|
| `business-partner-portal/business-partner.aurora.yaml` | `BusinessPartnerPortalBusinessPartner` | `tenantId` | `IamTenant` |
| `business-partner-portal/partner-contact.aurora.yaml` | `BusinessPartnerPortalPartnerContact` | `accountId` | `IamAccount` |
| `iam/user.aurora.yaml` | `IamUser` | `accountId` | `IamAccount` |
| `o-auth/refresh-token.aurora.yaml` | `OAuthRefreshToken` | `accessTokenId` | `OAuthAccessToken` |
| `whatsapp/message.aurora.yaml` | `WhatsappMessage` | `accountId` | `IamAccount` |

**Resolución**: shape 1 generalizada (Decisión 1) cubre ambas cardinalidades válidas (`many-to-one` y `one-to-one`). Cardinalidad resultante: ambas → `'one'`.

### Pivots encontrados

10 pivots, todos con 2 props (los FK estándar):

- `IamAccount` ↔ `IamRole` via `IamRoleAccount`
- `IamAccount` ↔ `IamTenant` via `IamTenantAccount`
- `IamPermission` ↔ `IamRole` via `IamPermissionRole`
- `KitchenSinkMyModule` ↔ ? via `KitchenSinkMyModuleRole`
- `OAuthApplication` ↔ `OAuthClient` via `OAuthApplicationClient`
- `ProductionPlanningProductionOrderPosition` ↔ ? via `ProductionPlanningAccountProductionOrderPosition`

Todos siguen el patrón estándar: pivot como aggregate independiente con dos shape-1 many-to-one internas. Confirma la Decisión 4 (non-goal: emitir entry relation hacia el pivot desde el padre).

## 1.4 — Alias `@app/*`

**Confirmado**: el alias existe en proyectos consumers (vista en bundled controllers: `from '@app/iam/tag'` en `iam-get-tags.controller.ts`).

**Convención establecida por el usuario**: usar siempre el barrel más cercano al root cuando ambos caminos resuelven al mismo símbolo. `@app/iam/tag` sobre `@app/iam/tag/domain`.

**Razonamiento**: `src/@app/<bc>/<mod>/index.ts` re-exporta `./domain`, que a su vez re-exporta `./iam-tag.field-schema`. Por transitividad, `IamTagFieldSchema` es accesible desde `@app/iam/tag` directamente. Esta es la API pública canónica del módulo.

Ver Decisión 5 del design actualizada en consecuencia.

## Decisiones derivadas (resumen)

Todas las decisiones de esta investigación están formalizadas en `design.md`. Resumen de lo que esta investigación cambió frente al design original:

1. **Shape 1 generalizada** — ya no es exclusivamente many-to-one; incluye one-to-one owning side (Decisión 1).
2. **Validación explícita** de YAML inválido: `one-to-many`/`many-to-many` en shape 1, `many-to-one` en shape 2 (Decisiones 1 y 2).
3. **Import path "closest-to-root"** — `@app/<modulePath>`, no `/domain` (Decisión 5).
4. **Helper TS** obligatorio — no inline — con tipos de union `FieldSchemaEntry` (Decisión 8, nueva).
5. **Fallback "minus Id"** se mantiene aunque la auditoría muestre 0 casos que lo ejerciten, porque es defensa barata (Decisión 6 actualizada).
