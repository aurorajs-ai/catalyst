---
bounded_contexts:
  - dashboard
aggregates:
  - dashboard/layout
last_updated: 2026-06-22
keywords:
  - account XOR role
  - accountId roleId
  - propietario mutuamente excluyente
  - mutually exclusive owner
  - invariante de propietario
  - owner invariant
  - DashboardLayout
  - assertXorOwner
  - xorOwnerViolation
  - BadRequestException
  - FKs nullable
  - nullable foreign keys
  - role-template diferido
paths:
  - blueprint/dashboard/layout.module.yaml
  - backend/src/@app/dashboard/layout/domain/dashboard-layout.field-schema.ts
  - backend/src/@app/dashboard/layout/application/save-my-layout/dashboard-save-my-layout-layout.handler.ts
  - backend/src/@app/dashboard/layout/application/save-my-layout/dashboard-save-my-layout-layout.handler.spec.ts
  - backend/src/@app/dashboard/layout/infrastructure/drizzle/dashboard-drizzle-layout.schema.ts
---

# Reglas de DashboardLayout

> **Glosario**:
>
> - **`DashboardLayout`**: agregado del bounded context `dashboard` que persiste la disposición de widgets de un único propietario. Cada layout agrupa sus `DashboardLayoutItem` (los widgets colocados, con su geometría `{ x, y, cols, rows }`).
> - **propietario (owner)**: quién posee el layout. Hoy solo existe el caso por usuario (`accountId`, resuelto del principal JWT vía `@CurrentAccount()`). El caso por rol (`roleId`, plantilla compartida) tiene la columna reservada pero su lógica de resolución está **diferida**.
> - **`accountId` / `roleId`**: dos columnas UUID **nullable** en `DashboardLayout`. `accountId` se declara con `avoidConstraint: true` — es un UUID lógico sin FK física a `iam` a nivel de base de datos. `roleId` reserva espacio para la historia de plantillas sin requerir migración cuando esa feature aterrice.
> - **`assertXorOwner`**: función exportada del handler de guardado que valida el invariante XOR antes de cualquier persistencia. Se exporta para poder testear la lógica del guard de forma aislada.
> - **invariante XOR (eXclusive OR)**: regla lógica "exactamente uno de los dos". Aplicada aquí: exactamente un propietario presente — ni cero (huérfano), ni dos (propiedad ambigua).

---

## BR-DASHBOARD-LAYOUT-001 — Un `DashboardLayout` pertenece a una account XOR a un role: propietario único, nunca ambos ni ninguno

| Campo     | Valor                                                                                  |
| --------- | -------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                |
| Severidad | `blocking`                                                                              |
| Origen    | openspec/changes/archive/2026-06-22-add-composable-dashboard-widgets/proposal.md       |

### Enunciado

Un `DashboardLayout` tiene dos foreign keys de propietario — `accountId` (por usuario, único caso vivo hoy) y `roleId` (plantilla por rol, lógica diferida) — **ambas nullable pero mutuamente excluyentes, y al menos una presente**. Es decir: exactamente un propietario. El handler de persistencia (`assertXorOwner`) rechaza con `BadRequestException` (mensaje i18n `dashboard.layout.xorOwnerViolation`) tanto el caso "ambos propietarios" como el caso "ningún propietario", **antes** de escribir nada. Un string vacío cuenta como ausente (`accountId !== '' && accountId != null`). El invariante guarda el contrato de columnas desde el día uno aunque la resolución de plantillas por rol todavía no exista: el modelo admite las dos FKs, pero el dominio nunca permite un layout sin dueño ni con dueño ambiguo. En el camino vivo (guardado por usuario), `accountId` viene del principal JWT y `roleId` es siempre `null`, de modo que el guard pasa por la rama account-only.

A nivel de propiedad por usuario, el invariante se refuerza en la base de datos con un **índice único parcial** sobre `account_id` restringido a `WHERE role_id IS NULL`: garantiza **como máximo un layout por usuario** y cierra el TOCTOU del patrón find-or-create de `save-my-layout` (dos guardados concurrentes que, sin el índice, crearían dos layouts para la misma cuenta). El índice está acotado a `role_id IS NULL`, de modo que la futura historia de plantillas por rol queda intacta.

### Casos exhaustivos

| # | Condición (`accountId`, `roleId`)            | Resultado                                                            |
| - | -------------------------------------------- | ------------------------------------------------------------------- |
| 1 | account presente, role `null` (account-only) | acepta — rama viva del guardado por usuario                          |
| 2 | role presente, account `null` (role-only)    | acepta — rama reservada para plantillas por rol (lógica diferida)    |
| 3 | ambos presentes                              | `BadRequestException` `dashboard.layout.xorOwnerViolation`           |
| 4 | ambos `null`                                 | `BadRequestException` `dashboard.layout.xorOwnerViolation`           |
| 5 | ambos string vacío `''`                      | tratado como ausente → cae en el caso 4 → `BadRequestException`      |
| 6 | dos guardados concurrentes del mismo usuario | el índice único parcial (`account_id` `WHERE role_id IS NULL`) deja pasar un solo layout; el segundo insert falla a nivel de BD (sin doble layout) |

### Implementa

- `blueprint/dashboard/layout.module.yaml` — declara `accountId` y `roleId` como `id` nullable; `accountId` con `avoidConstraint: true` (UUID lógico, sin FK física a `iam`)
- `backend/src/@app/dashboard/layout/domain/dashboard-layout.field-schema.ts:21-44` — field schema con `accountId` (`type: id`, `nullable: true`) y `roleId` (`type: id`, `nullable: true`), más sus relaciones `account`/`role` cardinalidad `one`
- `backend/src/@app/dashboard/layout/application/save-my-layout/dashboard-save-my-layout-layout.handler.ts:54-76` — `assertXorOwner(accountId, roleId)`: lanza `BadRequestException` con `params: { rule: 'BR-DASHBOARD-LAYOUT-001' }` en los casos "ambos" y "ninguno"
- `backend/src/@app/dashboard/layout/application/save-my-layout/dashboard-save-my-layout-layout.handler.ts:150` — invocación del guard en el camino de guardado, antes de persistir (`resolvedRoleId` siempre `null` en el camino por usuario)
- `backend/src/@app/dashboard/layout/infrastructure/drizzle/dashboard-drizzle-layout.schema.ts:31-40` — índice único parcial `dashboard_layout_account_id_unique` sobre `account_id` `WHERE role_id IS NULL`; refuerzo en BD del "máximo un layout por usuario" (caso 6). No expresable en YAML (sin cláusula `where`), por eso vive en el modelo

### Tests

- `backend/src/@app/dashboard/layout/application/save-my-layout/dashboard-save-my-layout-layout.handler.spec.ts:96-116` — `describe('assertXorOwner — BR-DASHBOARD-LAYOUT-001 XOR guard')` con 5 casos: account-only (no lanza), role-only (no lanza), ambos (lanza `BadRequestException`), ambos `null` (lanza), ambos `''` (lanza)

---

## BR-DASHBOARD-LAYOUT-002 — El dashboard guarda y devuelve la config de un widget sin interpretarla

| Campo     | Valor                                                                                           |
| --------- | ------------------------------------------------------------------------------------------------ |
| Estado    | `active`                                                                                          |
| Severidad | `blocking`                                                                                        |
| Origen    | `openspec/changes/archive/2026-09-25-add-report-driven-dashboard-widgets/proposal.md`             |

### Enunciado

Cada `DashboardLayoutItem` tiene una columna opcional `config` (`jsonb`, nullable) que pertenece a la
instancia del widget colocado. El bounded context `dashboard` la guarda, la devuelve y la reenvía de
forma **opaca**: `save-my-layout` la reenvía tal cual (`item.config ?? null`) al crear cada item, y
`my-layout` la devuelve sin tocarla — el dashboard nunca lee su contenido, no la valida contra ningún
esquema y no la migra entre versiones; un `config` semánticamente inválido para el widget que lo posee
no impide el guardado, solo se manifiesta cuando ESE widget se renderiza. En el frontend, el valor
llega al widget montado sin transformación: `inputsFor(itemId)` solo añade `config` (y un callback
`reconfigure`) a las entradas de un widget que declara un contrato de configuración
(`AuroraWidgetDef.config`); un widget sin contrato recibe exactamente `def.inputs`, igual que antes de
este cambio. La única guarda que existe sobre la forma de `config` es genérica y ajena al dashboard: el
`JsonbTypeHandler` que `@ApplySchema` aplica en la creación del item acepta cualquier `object` o
`array` JSON y rechaza un primitivo (string, number, boolean) — no es una regla de negocio del
dashboard, es la validación de tipo del propio framework.

### Casos exhaustivos

| # | Condición                                                                                   | Resultado                                                                                              |
| - | --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| 1 | Item guardado con `config` (objeto JSON válido)                                               | Se persiste tal cual y se devuelve idéntico en `dashboardMyLayoutLayout`                                    |
| 2 | Item guardado sin `config`                                                                    | Se persiste `config: null`                                                                                 |
| 3 | Item existente antes de la migración que añade la columna                                     | Tras la migración, `config = null` y el item renderiza exactamente igual que antes del cambio               |
| 4 | `config` es un JSON válido pero semánticamente inválido para el widget que lo posee (p. ej. un `reportId` que ya no existe) | El guardado NO falla; el fallo solo aparece cuando ese widget se renderiza (su propio estado de error)      |
| 5 | `config` es un valor JSON primitivo (string, number, boolean)                                 | `JsonbTypeHandler.validate()` lo rechaza en la creación del item (error de tipo), antes de llegar al dashboard como decisión de negocio |
| 6 | El widget montado en esa instancia declara contrato de configuración (`AuroraWidgetDef.config`) | Recibe `{ ...def.inputs, config, reconfigure }`; `config` es el valor de la instancia sin transformar        |
| 7 | El widget montado NO declara contrato de configuración                                        | Recibe exactamente `def.inputs`; ni `config` ni `reconfigure` se añaden                                     |
| 8 | Dos instancias del MISMO widget con configuraciones distintas                                 | Cada instancia montada recibe solo su propia `config`, nunca la de la otra                                  |

### Implementa

- `blueprint/dashboard/layout-item.module.yaml` — declara `config` (`type: jsonb`, `nullable: true`) con una `description` que fija la opacidad: el dashboard no la lee, valida ni migra; cualquier id anidado (p. ej. un `reportId`) es una referencia blanda que resuelve el widget propietario, igual que `widgetId`.
- `backend/src/database/migrations/drizzle/20260925115936_add-dashboard-layout-item-config/migration.sql` — `ALTER TABLE "dashboard_layout_item" ADD COLUMN "config" jsonb;` (nullable, sin backfill).
- `backend/src/@app/dashboard/layout-item/domain/dashboard-layout-item.field-schema.ts:64-67` — entrada `{ name: 'config', type: 'jsonb', nullable: true }`, consumida por `@ApplySchema` en `DashboardCreateLayoutItemHandler.main`.
- `packages/core-back/src/modules/type-handlers/handlers/json.type-handler.ts:15-25` — `JsonbTypeHandler.validate()`: acepta cualquier `object`/`array`, rechaza un primitivo — el único guard real sobre la forma de `config`, genérico del framework, no del dashboard.
- `backend/src/@app/dashboard/layout/application/save-my-layout/dashboard-save-my-layout-layout.handler.ts:214` — `config: item.config ?? null` reenviado sin interpretar, junto al resto de campos del item.
- `backend/src/@api/dashboard/layout/graphql/dashboard-layout.graphql:87` — `config: JSON` (opcional) en `DashboardSaveMyLayoutItemInput`; `DashboardLayoutItem` expone `config` por ser un campo regenerado del módulo.
- `frontend/src/app/domains/admin/apps/dashboard/layout/data-access/layout.types.ts:20-49` — `config?: unknown` en `DashboardLayoutItem` / `config: unknown` (siempre explícito, `null` si no hay) en `DashboardSaveLayoutItem`.
- `frontend/src/app/domains/admin/apps/dashboard/layout/data-access/layout.graphql.ts:35` — selección `config` dentro de `items` en `myLayoutQuery`.
- `frontend/src/@aurora/modules/widget/aurora-widget-def.ts:43-63` — `AuroraWidgetConfigContract` (`version`, `validateConfig(config: unknown, context?: unknown)`, `editor`), tipado sobre `unknown`: el framework no importa ningún BC concreto (HR-PORTS-001).
- `frontend/src/app/domains/admin/apps/dashboard/features/dashboard.component.ts:386-403` — `inputsFor(itemId)`: el merge de `config`/`reconfigure` solo ocurre cuando `widget.config !== undefined`; en caso contrario devuelve `widget.inputs` sin cambios.
- `frontend/src/app/domains/admin/apps/dashboard/features/widget-catalog-dialog.component.ts:443-449` — `selectWidget()`: un widget sin contrato se añade de inmediato con `config: null`; uno con contrato abre el paso de configuración en su lugar.

### Tests

- `backend/src/@app/dashboard/layout/application/save-my-layout/dashboard-save-my-layout-layout.handler.spec.ts:302` — `'forwards config as-is to the create handler when the item declares one'`
- `backend/src/@app/dashboard/layout/application/save-my-layout/dashboard-save-my-layout-layout.handler.spec.ts:323` — `'forwards config: null to the create handler when the item carries no configuration'`
- `frontend/src/app/domains/admin/apps/dashboard/features/dashboard.component.spec.ts:173` — `'sends each item's config from the configByItemId map'`
- `frontend/src/app/domains/admin/apps/dashboard/features/dashboard.component.spec.ts:192` — `'sends null config for an item absent from the configByItemId map'`
- `frontend/src/app/domains/admin/apps/dashboard/features/dashboard.component.spec.ts:506` — `'returns exactly def.inputs, with no config/reconfigure keys added'`
- `frontend/src/app/domains/admin/apps/dashboard/features/dashboard.component.spec.ts:524` — `'returns def.inputs plus the instance config and a callable reconfigure'`
- `frontend/src/app/domains/admin/apps/dashboard/features/dashboard.component.spec.ts:547` — `'gives each instance of the SAME widget only its own config — never the other one's'`
- `frontend/src/app/domains/admin/apps/dashboard/features/dashboard.component.spec.ts:576` — `'passes null config for a configurable widget instance with no stored configuration'`
- `frontend/src/app/domains/admin/apps/dashboard/features/widget-catalog-dialog.component.spec.ts:111` — `'emits the item immediately with config: null, never showing a configuration step'`
- `frontend/src/app/domains/admin/apps/dashboard/features/widget-catalog-dialog.component.spec.ts:133` — `'shows the configuration step (editor mounted) instead of emitting immediately'`

### Reglas relacionadas

- **BR-DASHBOARD-LAYOUT-001** — complementaria: el guard XOR de propietario sigue corriendo antes de escribir cualquier item; `config` viaja dentro de los items que ese guardado ya reemplaza, sin tocar la resolución de propietario.
