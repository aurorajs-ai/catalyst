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
  - cliter/dashboard/layout.aurora.yaml
  - backend/src/@app/dashboard/layout/domain/dashboard-layout.field-schema.ts
  - backend/src/@app/dashboard/layout/application/save-my-layout/dashboard-save-my-layout-layout.handler.ts
  - backend/src/@app/dashboard/layout/application/save-my-layout/dashboard-save-my-layout-layout.handler.spec.ts
  - backend/src/@app/dashboard/layout/infrastructure/sequelize/dashboard-sequelize-layout.model.ts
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

- `cliter/dashboard/layout.aurora.yaml` — declara `accountId` y `roleId` como `id` nullable; `accountId` con `avoidConstraint: true` (UUID lógico, sin FK física a `iam`)
- `backend/src/@app/dashboard/layout/domain/dashboard-layout.field-schema.ts:21-44` — field schema con `accountId` (`type: id`, `nullable: true`) y `roleId` (`type: id`, `nullable: true`), más sus relaciones `account`/`role` cardinalidad `one`
- `backend/src/@app/dashboard/layout/application/save-my-layout/dashboard-save-my-layout-layout.handler.ts:54-76` — `assertXorOwner(accountId, roleId)`: lanza `BadRequestException` con `params: { rule: 'BR-DASHBOARD-LAYOUT-001' }` en los casos "ambos" y "ninguno"
- `backend/src/@app/dashboard/layout/application/save-my-layout/dashboard-save-my-layout-layout.handler.ts:150` — invocación del guard en el camino de guardado, antes de persistir (`resolvedRoleId` siempre `null` en el camino por usuario)
- `backend/src/@app/dashboard/layout/infrastructure/sequelize/dashboard-sequelize-layout.model.ts:31-40` — índice único parcial `dashboard_layout_account_id_unique` sobre `account_id` `WHERE role_id IS NULL`; refuerzo en BD del "máximo un layout por usuario" (caso 6). No expresable en YAML (sin cláusula `where`), por eso vive en el modelo

### Tests

- `backend/src/@app/dashboard/layout/application/save-my-layout/dashboard-save-my-layout-layout.handler.spec.ts:96-116` — `describe('assertXorOwner — BR-DASHBOARD-LAYOUT-001 XOR guard')` con 5 casos: account-only (no lanza), role-only (no lanza), ambos (lanza `BadRequestException`), ambos `null` (lanza), ambos `''` (lanza)
