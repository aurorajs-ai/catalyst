---
bounded_contexts:
  - iam
aggregates:
  - iam/tenant
last_updated: 2026-09-27
keywords:
  - managedBy
  - managed_by
  - registro gestionado
  - managed record
  - iamAssertManagedRecordWritable
  - iamForeignManagedWhere
  - iamCallerManagedBy
  - business-partner-portal
paths:
  - backend/src/@app/iam/shared/functions/iam-managed-by.function.ts
  - backend/src/@app/iam/tenant/application/create/iam-create-tenant.handler.ts
  - backend/src/@app/iam/tenant/application/update/iam-update-tenant-by-id.handler.ts
  - backend/src/@app/iam/tenant/application/delete/iam-delete-tenant-by-id.handler.ts
  - backend/src/@app/iam/tenant/application/update/iam-update-tenants.handler.ts
  - backend/src/@app/iam/tenant/application/delete/iam-delete-tenants.handler.ts
  - backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.ts
  - cliter/iam/tenant.aurora.yaml
---

# Reglas de Tenant (IAM)

> **Glosario**:
>
> - **`managedBy`**: propiedad de solo lectura para el cliente que identifica el módulo dueño del
>   registro. `null` significa que lo gestiona IAM directamente.

---

## BR-IAM-TENANT-001 — Un tenant con `managedBy` informado solo lo modifica o borra el módulo que lo gestiona

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-09-27-add-iam-managed-by/proposal.md`   |

### Enunciado

`managedBy` identifica el módulo que gestiona el tenant; `null` significa que lo gestiona IAM. Si
tiene valor, solo un llamante que declare esa misma identidad en `HandlerMeta.meta.managedBy` puede
actualizarlo o borrarlo, por id o en masa; cualquier otro recibe 409
(`iam.error.managedRecordLocked` / `iam.error.managedRecordLockedBulk`). El valor solo se escribe al
crear, desde `meta`; el cliente nunca lo envía (400). Los transportes REST y GraphQL nunca escriben
`meta.managedBy`; solo lo hacen los adaptadores de `@bridges/iam` del módulo dueño.

### Casos exhaustivos

Misma casuística que **BR-IAM-ACCOUNT-005** (vive en
[`account.md`](./account.md)), aplicada a `iam/tenant` en lugar de `iam/account`: los siete casos
(registro sin gestor, gestor ausente/distinto/coincidente en operación por id, infractor dentro de
un filtro masivo, envío cliente de `managedBy`, declaración del creador) son los mismos, solo cambia
el agregado.

### Implementa

- `backend/src/@app/iam/shared/functions/iam-managed-by.function.ts:22,33,54,71` — mismas cuatro funciones compartidas que BR-IAM-ACCOUNT-005; no hay una versión "tenant" separada.
- `backend/src/@app/iam/tenant/application/create/iam-create-tenant.handler.ts:112` — escribe `managedBy` desde `meta.managedBy` (o `null`) al crear.
- `backend/src/@app/iam/tenant/application/update/iam-update-tenant-by-id.handler.ts:62` — invoca la guarda antes de cualquier otro chequeo al actualizar por id.
- `backend/src/@app/iam/tenant/application/delete/iam-delete-tenant-by-id.handler.ts:45` — invoca la guarda antes de borrar por id.
- `backend/src/@app/iam/tenant/application/update/iam-update-tenants.handler.ts:40` — compone el WHERE de detección de infractores en la actualización masiva.
- `backend/src/@app/iam/tenant/application/delete/iam-delete-tenants.handler.ts:34` — compone el WHERE de detección de infractores en el borrado masivo.
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.ts:158` — declara `business-partner-portal` como identidad que el portal pasa en cada escritura contra IAM (misma constante que BR-IAM-ACCOUNT-005, compartida entre tenant y account).

### Tests

- `backend/src/@app/iam/tenant/application/create/iam-create-tenant.handler.spec.ts` — `'persists managedBy from handlerMeta.meta.managedBy when the caller declares one'`, `'persists managedBy = null when no caller identity is declared'`, `'rejects a client-supplied managedBy on create'`.
- `backend/src/@app/iam/tenant/application/update/iam-update-tenant-by-id.handler.spec.ts` — `'rejects an update on a managed record when the caller declares a DIFFERENT identity'`, `'proceeds when the caller declares the SAME identity as the managed record'`, `'rejects a client-supplied managedBy on update'`.
- `backend/src/@app/iam/tenant/application/delete/iam-delete-tenant-by-id.handler.spec.ts` — `'rejects a delete on a managed record when the caller declares NO identity'`, `'proceeds when the record has managedBy = null, regardless of caller identity'`.
- `backend/src/@app/iam/tenant/application/update/iam-update-tenants.handler.spec.ts` — `'rejects a bulk update whose filter matches a foreign-managed tenant'`, `'still rejects with constraint: { limit: 0 } — pagination cannot hide a managed record'`, `'rejects a client-supplied managedBy on bulk update'`.
- `backend/src/@app/iam/tenant/application/delete/iam-delete-tenants.handler.spec.ts` — `'rejects a bulk delete whose filter matches a foreign-managed tenant'`, `'proceeds when the caller declares the SAME identity as every matched managed row'`.
- `backend/test/acceptance/business-partner-portal/business-partner-portal-iam-provisioning.e2e-spec.ts` — Scenario 9: `'the provisioned tenant is persisted with managedBy = business-partner-portal'`.

### Reglas relacionadas

- **BR-IAM-ACCOUNT-005** — la misma regla aplicada a `iam/account`; vive en [`account.md`](./account.md).
