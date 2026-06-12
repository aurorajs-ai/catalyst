# Proposal: add-hub-app-edit

## Why

El listado de aplicaciones del Hub (`/hub/app`) no permite editar un registro: el menú de acciones de cada fila solo ofrece *Delete*, no hay forma de ver el detalle de una app ni — la necesidad principal — de activarla/desactivarla (`isActive`). Toda la tubería de update ya existe (backend `hubUpdateAppById` completo con permiso `hub.app.update`, mutaciones GraphQL en el data-access del frontend, rama de edit en `onDialogSave`); el frontend del módulo quedó generado con una versión anterior del template del CLI que omitía el flujo de edición (*frontend codegen drift*). Solo falta la capa de UI que lo invoque.

## What Changes

- **Opción Edit en el actions cell** (`app-list-actions-cell.component.ts`): nuevo ítem de menú *Edit* con su input `onRequestEdit`, siguiendo la forma exacta del template actual del CLI (`__module_name__-list-actions-cell.component.ts.eta`).
- **Flujo de edición en el list component** (`app-list.component.ts`): método `onEdit(app)` que carga el registro fresco con `shell.fetchForEdit(app.id)`, abre el diálogo en modo `edit`, y título/botón del diálogo dependientes del modo (hoy dicen "Create" fijo). La rama de update de `onDialogSave` ya existe y se reutiliza tal cual.
- **Formulario consciente del modo** (`app-form.component.ts`):
  - Switch `HlmSwitch` para `isActive` (hoy el control existe en el `FormGroup` pero no tiene representación visual) — habilita activar/desactivar la app.
  - `code` deshabilitado en modo `edit`: es el `client_id` OAuth público, inmutable tras el registro (el control deshabilitado queda fuera de `form.value`).
  - `redirectUri` visible y `required` solo en modo `new`: es un dato de provisión OAuth que no existe en los registros ya creados; mantenerlo requerido en edit dejaría el form inválido siempre.
- **Guard de inmutabilidad en backend** (`hub-update-app-by-id.handler.ts`): strip silencioso — `delete` de `code` y `applicationId` del payload antes del `Obj.diff` — de modo que esos campos jamás se actualicen aunque lleguen por API (REST o GraphQL). Con test unitario que lo demuestre.
- **i18n**: claves nuevas que requiera el flujo de edición en los `*.json` del scope `hub` (p. ej. título del diálogo en modo edit), en todos los idiomas presentes.
- **Sin cambios en `cliter/hub/app.aurora.yaml`**: `excludedOperations: update` excluye solo la operación bulk (`hubUpdateApps`); `updateById` nunca estuvo excluida. El YAML es correcto tal cual.

## Capabilities

### New Capabilities

(ninguna)

### Modified Capabilities

- `hub-app-registry`: se añade el requirement de **editar una aplicación registrada** — actualizar metadatos mutables (name, description, url, icon, color, sort) y alternar `isActive` desde la UI del listado, con `code` y `applicationId` inmutables extremo a extremo (UI deshabilitada + strip en el handler).

## Business rules affected

- **BR-HUB-APP-003** — `mantiene`. El fetch de edición usa el fragment `fields` del data-access, que no selecciona `secret`; el flujo de edit no abre ningún camino de lectura nuevo del secret.
- **BR-HUB-APP-004** — `mantiene`. Las operaciones administrativas conservan sus permisos `hub.app.*`; el update sigue protegido por `hub.app.update` ya sembrado.
- **BR-HUB-APP-006** — `mantiene`. El strip de `applicationId` refuerza el dueño único bidireccional de la identidad OAuth: el update no puede re-vincular un HubApp a otra OAuthApplication.
- **BR-HUB-APP-009** — `mantiene`. Su tabla de casos ya asume "Update de un HubApp existente → `applicationId` y `OAuthApplication` permanecen intactos"; este cambio convierte esa asunción en código verificado.
- **BR-HUB-APP-012** — `mantiene`. La inmutabilidad de `code` en update protege el namespace y la unicidad forzada en el registro.

### Nuevas

- en `hub/app` — `code` y `applicationId` son inmutables en el update de HubApp: el handler los elimina del payload (strip silencioso) antes de calcular el delta, y la UI deshabilita `code` en modo edición.

## Harness rules applicable

- **HR-CODEGEN-001** — COMPLY. Se editan directamente los archivos `@aurora-catalyst-generated` afectados (actions cell, list, form, handler); `.origin` reconciliará en futuras regeneraciones. Las ediciones siguen la forma del template actual del CLI para minimizar el diff de reconciliación.
- **HR-ACL-001** — COMPLY. No se introduce ningún `as unknown as`; los tipos provienen de `@src/src/app/aurora.types` (frontend) y `@api/graphql` (backend).
- **HR-MODES-001** — COMPLY. Fix dirigido al módulo hub/app; sin generalizaciones especulativas ni cambios en el CLI.
- **HR-BARRELS-001** — COMPLY. Los imports nuevos usan los barrels públicos existentes (`@aurora`, `@spartan-ng/helm/*`); sin deep-paths nuevos.
- **HR-BARRELS-002** — COMPLY. No se tocan `@bridges`.
- **HR-FLOWS-001** — COMPLY. No se crea ningún flujo hand-written nuevo; se reutiliza el CRUD generado.

## Impact

- **Frontend** (`frontend/src/app/domains/admin/bounded-contexts/hub/app/`):
  - `features/app-list-actions-cell.component.ts` — ítem Edit + input `onRequestEdit`.
  - `features/app-list.component.ts` — `onEdit`, wiring del cell, título/botón del diálogo por modo.
  - `features/app-form.component.ts` — switch `isActive`, `code` disabled en edit, `redirectUri` solo en new.
  - `i18n` del scope `hub` — claves nuevas del flujo de edición.
- **Backend** (`backend/src/@app/hub/app/application/update/`):
  - `hub-update-app-by-id.handler.ts` — strip de `code`/`applicationId`.
  - `hub-update-app-by-id.handler.spec.ts` — test del strip (nuevo o ampliado).
- **APIs**: ninguna firma cambia; `hubUpdateAppById` ya existía. Cambio de comportamiento: `code`/`applicationId` en el payload pasan a ser ignorados (antes se persistían — comportamiento erróneo nunca expuesto en UI).
- **Referencia viva**: `frontend/src/app/domains/admin/bounded-contexts/o-auth/application/` implementa este mismo patrón de edición con `fetchForEdit`.
