# Proposal — add-business-partner-portal-bc

## Why

El BC `business-partner-portal` (portal de proveedores: partners, contactos, facturas de compra/venta, modos de pago y documentos de proveedor) vive hoy solo en el repo legacy `aurora`; en `aurora-catalyst` existen los esquemas (`blueprint/business-partner-portal/`, sincronizados en junio) pero **cero código generado**. El cliente necesita el BC operativo en catalyst, y cada semana que ambos repos divergen crece el drift (ya hay uno real: el estado `VALIDATED` de supplier-document, introducido en legacy el 13-may, no llegó a la copia de catalyst).

## What Changes

Este change es la **base** de la migración (fase 1 de 3). Los dos follow-ups quedan declarados fuera de alcance al final de esta sección.

- **Conciliación de esquemas** (`blueprint/business-partner-portal/`), con legacy como verdad:
  - `supplier-document.aurora.yaml`: restaurar el estado `VALIDATED` (sustituye a `VALIDATING`) en el enum de `status` y su descripción, conservando el formato moderno de catalyst (`widget`, `dateTime`).
  - `business-partner.aurora.yaml`: **quitar el campo `addresses`** (relación 1:N con `partner-address`). `partner-address` se pospone a fase 2 porque depende del BC `common` (country + administrative areas), que aún no está generado en catalyst. El campo se restaurará cuando se migre.
  - `CONTEXT.md`: fusionar la versión legacy (11-may, más reciente) con la adaptación de catalyst, marcando como aspiracional lo no implementado (validaciones de upload, enum `SENT_TO_SAP` inexistente).
  - Importar `business-rules/supplier-document.md` del catálogo legacy (ver «Business rules affected»).
- **Generación de 9 módulos** con `catalyst generate` (backend NestJS/Drizzle + frontend Angular): `business-partner`, `partner-contact`, `payment-mode`, `payment-collection-mode`, `purchase-invoice-header`, `purchase-invoice-position`, `sales-invoice-header`, `sales-invoice-position`, `supplier-document`. Los `additionalApis` declarados en `supplier-document` (variantes tenant, upload-files, validate, reject, recover) se generan como **scaffolds sin lógica**; la lógica llega en el follow-up 2.
- **Wiring de app**: navegación del BC (sin replicar el bug legacy del `id: supplierDocuments` duplicado), i18n, permisos vía seed del BC, y seed de los 3 key-values de configuración (`BUSINESS_PARTNER_PORTAL_PARENT_TENANT_ID`, `BUSINESS_PARTNER_PORTAL_OAUTH_CLIENT_ID`, `BUSINESS_PARTNER_PORTAL_CONTACT_ROLE_ID`) que consumirá el follow-up 1.
- **NO se porta** el código muerto legacy (`@app/business-partner-portal/purchase-invoice/`, `purchase-invoice-line/`, `sales-invoice/`, `sales-invoice-line/` — nomenclatura antigua, cero referencias).

Fuera de alcance (follow-ups ya acordados):

1. **Aprovisionamiento IAM** (`add-bpp-iam-provisioning`): crear `IamTenant` hijo al crear un business-partner; crear/sincronizar/borrar `IamAccount`+`IamUser` desde partner-contact (`isUser`, `isPrincipal`). En catalyst exige ports en `@bridges/` (HR-BRIDGES-001) en lugar del dispatch directo cross-BC del legacy.
2. **Flujo documental de supplier-document** (`add-bpp-supplier-document-flow`): lógica de upload/validate/reject/recover en los handlers scaffolded, vistas admin vs tenant, 3 diálogos custom, pipes de color y acciones de grid.

## Capabilities

### New Capabilities

- `business-partner-portal-modules`: los 9 módulos CRUD del BC generados y operativos en backend y frontend — esquemas conciliados como fuente de verdad (incluido el enum de `status` de supplier-document con `VALIDATED`), navegación, permisos, i18n, key-values sembrados, y la exclusión explícita de `partner-address` en fase 1.

### Modified Capabilities

None
(el BC no tiene specs previos en catalyst; todo es capability nueva)

## Business rules affected

No hay reglas existentes en el catálogo de catalyst para `business-partner-portal` (verificado en `blueprint/business-rules-index.json`); ninguna regla de otros BCs se contradice — el change no toca lógica de dominio, solo esquemas y generación estándar.

### Nuevas

- BR-BPP-SUPPLIER-DOCUMENT-001 en `business-partner-portal/supplier-document` — Transición de validación restringida a origen UPLOADED (importada verbatim del catálogo legacy, identificador preservado).
- BR-BPP-SUPPLIER-DOCUMENT-002 en `business-partner-portal/supplier-document` — Transición de recuperación restringida a origen REJECTED con limpieza de `rejectionNotes` (importada verbatim del catálogo legacy, identificador preservado).

Nota: ambas reglas se importan como fichero completo (`blueprint/business-partner-portal/business-rules/supplier-document.md`) + regeneración del índice (`pnpm br:generate`), no vía `/business-rules:promote` (no son reglas nuevas de este change, son catálogo migrado). Sus secciones `### Implementa` referencian código que llegará en el follow-up 2; se anotará esa condición al importar y se actualizarán las rutas al aterrizar ese change.

## Harness rules applicable

- **HR-CODEGEN-001** (blocking) — COMPLY: todo el código nace de `catalyst generate`; cualquier ajuste posterior se hace editando los ficheros generados (`.origin` reconcilia), sin módulos sombra.
- **HR-FLOWS-001** (blocking) — COMPLY: este change no escribe flows a mano; los endpoints extra de supplier-document son scaffolds declarativos del propio generador (`additionalApis`).
- **HR-MODULES-001** (blocking) — COMPLY: el wiring de módulos es el emitido por el generador; sin módulos paralelos por flow.
- **HR-BARRELS-002** (blocking) / **HR-BARRELS-001** (informational) — COMPLY: barrels según salida del generador; sin imports profundos manuales nuevos.
- **HR-ACL-001** (blocking) — COMPLY: sin `as unknown as`; los tipos canónicos vienen de `@api/graphql` generado.
- **HR-MODES-001** (informational) — COMPLY: sesión en Solution mode; la tarea es consumo del CLI, no cambios al generador.
- **HR-BRIDGES-001** y **HR-PORTS-001** (blocking) — no gobiernan rutas tocadas por este change (no se escribe nada bajo `@bridges/` ni `@aurora/`); gobernarán el follow-up 1 (aprovisionamiento IAM), donde ya está decidido cumplirlas vía ports en `@bridges/`.
- Punto de vigilancia para apply: `business-partner.aurora.yaml` declara relación 1:1 con `IamTenant` (cross-BC declarativa). Verificar cómo materializa el generador esa relación; si emitiera un import directo `@app/business-partner-portal → @app/iam`, tratarlo según HR-BRIDGES-001 antes de dar el módulo por bueno.

## Impact

- **`blueprint/business-partner-portal/`**: 3 ficheros editados (`supplier-document.aurora.yaml`, `business-partner.aurora.yaml`, `CONTEXT.md`) + 1 importado (`business-rules/supplier-document.md`) + índice `blueprint/business-rules-index.json` regenerado.
- **Backend**: nuevo árbol generado `backend/src/@app/business-partner-portal/` + `backend/src/@api/business-partner-portal/` (9 módulos), registro en el módulo raíz/seeder según patrón del generador; seed de permisos y key-values.
- **Frontend**: nuevo árbol generado bajo `frontend/src/app/domains/` para el BC (9 módulos list+detail), rutas, navegación, i18n.
- **Base de datos**: tablas nuevas de los 9 aggregates vía mecanismo estándar del generador; los 3 key-values se siembran con `value: null` (los valores reales por entorno los fija el follow-up 1 / operación).
- **Sin impacto** en BCs existentes ni en `@aurora`/`@bridges`; sin breaking changes (todo es superficie nueva).
- **Dependencias**: ninguna librería nueva; fase 2 (partner-address) queda bloqueada por la migración del BC `common`.
