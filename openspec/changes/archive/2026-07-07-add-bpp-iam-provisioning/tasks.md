# Tasks — add-bpp-iam-provisioning

TDD activo (tier Complex). Runner: `pnpm --filter aurora-back test` (backend),
`pnpm --filter aurora-front build` (frontend). Cada tarea de código
hand-written va precedida de su test en rojo. Los 6 handlers generados y el form
del frontend son código regenerable (`@aurora-catalyst-generated`): se cubren por
e2e/build+smoke, no por unit-test sobre la salida regenerable.

## 1. Ports/adapters cross-BC de IAM (`@bridges/iam`)

- [x] 1.1 (RED) Escribir spec en rojo de `IamTenantWriterAdapter`: forward de `IamCreateTenantInput` a `IamCreateTenantHandler`, `updateName` a `IamUpdateTenantByIdHandler`, `deleteById` a `IamDeleteTenantByIdHandler`, threadeando `repositoryOptions`. Espejo de `tools-key-value-seeder.adapter.spec.ts`.
- [x] 1.2 (GREEN) Implementar `@bridges/iam/tenant/`: `ports/iam-tenant-writer.port.ts` (`IIamTenantWriter`), `ports/iam-tenant-writer.token.ts` (`IAM_TENANT_WRITER`), `adapters/iam-tenant-writer.adapter.ts`, barrels `ports/index.ts` + `adapters/index.ts` + `index.ts`. Tipos canónicos de `@api/graphql`, sin doble cast (HR-ACL-001).
- [x] 1.3 (RED) Escribir spec en rojo de `IamAccountProvisionerAdapter`: `provision` delega en `IamCreateAccountHandler` con `roleIds`/`clientId`/`tenantIds`/`user` embebido; `deprovision` borra en orden usuario→cuenta (FK sin cascade).
- [x] 1.4 (GREEN) Implementar `@bridges/iam/account/ports/iam-account-provisioner.port.ts` (`IIamAccountProvisioner`), `.token.ts` (`IAM_ACCOUNT_PROVISIONER`) y `adapters/iam-account-provisioner.adapter.ts` (deprovisión leaf-first vía `IamDeleteUserByIdHandler` + `IamDeleteAccountByIdHandler`). Actualizar barrels.
- [x] 1.5 (GREEN) Wiring: `@bridges/providers/iam-tenant-writer.bridge.ts` e `iam-account-provisioner.bridge.ts` (`useExisting`), añadir a `@bridges/providers/index.ts`, registrar en `BridgesModule.providers` y exportar SOLO los tokens en `BridgesModule.exports` (HR-BARRELS-002). Registrar los adapters como providers de `IamModule`.

## 2. Servicio de aprovisionamiento (`@app/business-partner-portal`)

- [x] 2.1 (RED) Spec en rojo de `BusinessPartnerPortalIamProvisioningService` — rama tenant: crear partner crea `IamTenant` hijo (`parentId` = key-value `PARENT_TENANT_ID`, `name` = nombre del partner) y fija `payload.tenantId`; editar nombre sincroniza el tenant; borrar partner deprovisiona cuentas de contactos y borra el tenant en orden leaf-first. Mock de `IIamTenantWriter` / `IIamAccountProvisioner` / `IToolsKeyValueConfig`.
- [x] 2.2 (GREEN) Implementar la orquestación tenant del servicio (create/update/delete de `business-partner`), resolviendo key-values vía `IToolsKeyValueConfig` y threadeando `repositoryOptions`. **Nota**: `business-partner` no tiene campo `name` en el esquema generado (drift de `CONTEXT.md` vs `blueprint/business-partner-portal/business-partner.aurora.yaml`) — el servicio recibe el `tenantName` ya resuelto como parámetro explícito; el grupo 3 decide qué campo/fuente lo alimenta. Ver comentario de cabecera en el servicio.
- [x] 2.3 (RED) Spec en rojo — rama contacto: diff de `isUser` (`false→true` provisiona, `true→false` deprovisiona, `true→true` sincroniza sin duplicar), fija `partner-contact.accountId`; y rechazo determinista al marcar un segundo `isPrincipal = true` en el mismo partner (error de dominio traducible).
- [x] 2.4 (GREEN) Implementar la orquestación contacto del servicio (create/update/delete de `partner-contact` + guard de unicidad de `isPrincipal`).

## 3. Input custom + hooks transaccionales (backend)

- [x] 3.1 Autorar el input custom de create/update de `business-partner` que transporta el grupo `tenant` anidado `{ id, name, code, isActive }` (catalyst genera inputs planos desde columnas; no hay campos virtuales). Determinar el mecanismo idiomático (input custom que extiende el generado vs `additionalApi`) leyendo `catalyst-handler-composer/additional-apis-workflow.md` y el precedente HUB create-app; escalar con hipótesis si aparece un fork de diseño real.
- [x] 3.2 En `business-partner` create/update/delete: inyectar `DRIZZLE_CONNECTION`, abrir `db.transaction`, derivar `HandlerMeta` con `repositoryOptions.transaction`, invocar el servicio (crear/sincronizar `IamTenant` desde el grupo `tenant` y fijar `tenantId`; delete leaf-first). Envolver en `#region customizations` (HR-CODEGEN-001).
- [x] 3.3 En `partner-contact` create/update/delete: mismo patrón transaccional + servicio (`IamUser.name/surname ← firstName/lastName`, password del form, diff `isUser`). Threadear el `currentAccount` (vía `@CurrentAccount()`) al provisioner para el guard de escalada. `#region customizations`.
- [x] 3.4 Registrar `BusinessPartnerPortalIamProvisioningService` como provider en `@api/business-partner-portal/business-partner-portal.module.ts` (sin módulo paralelo, HR-MODULES-001).

## 4. Frontend (Signal Forms)

- [x] 4.1 Form de `business-partner` (Signal Forms): grupo `tenant` anidado `{ id (uuid autogenerado), name* (req, maxLength 128), code (maxLength 64), isActive }` que alimenta el `IamTenant`; sin campo `tenantId` plano. Espejo del form legacy (ver `app_form_signalforms_migration`).
- [x] 4.2 Form de `partner-contact` (Signal Forms): toggle `isUser` + grupo de credenciales condicional (password, visible solo con `isUser = true`); `firstName`/`lastName` ya existen y alimentan el `IamUser`. Threadear las credenciales al payload sin persistirlas como campo del contacto.
- [x] 4.3 Verificar build del frontend: `pnpm --filter aurora-front build` en verde.

## 5. Verificación de integración (e2e/acceptance)

- [x] 5.1 e2e en `backend/test/acceptance/business-partner-portal/`: crear partner provisiona tenant hijo; contacto con `isUser` provisiona cuenta+usuario; desactivar `isUser` deprovisiona; borrar partner borra tenant y cuentas en cascada; fallo del IAM revierte la operación (rollback); segundo `isPrincipal` rechazado.
- [x] 5.2 Ejecutar la suite del BC en verde: `pnpm --filter aurora-back test` (scope BPP + `@bridges/iam`).

## 6. Citas de reglas (opcional)

- [ ] 6.1 (opcional) Añadir citas `@rule BR-BPP-BUSINESS-PARTNER-NNN` / `BR-BPP-PARTNER-CONTACT-NNN` en JSDoc del servicio de aprovisionamiento una vez promovidas las reglas (paso 7.3).

## 7. Gates de calidad (contexto FRESCO, no el implementador)

- [x] 7.1 `/security-review` sobre el diff del cambio en contexto fresco. **Hecho**: 3 hallazgos (F1 HIGH, F2 MEDIUM, F3 LOW) corregidos con TDD.
- [x] 7.2 `judgment-day` (revisión dual ciega → fix → re-juicio) en contexto fresco. **Hecho**: R1 → 1 bloqueante (sync `true→true`) + 1 falso positivo descartado; fix opción A; R2 → **APPROVED** por ambos jueces; pulido final destapó y arregló un ciclo DI de boot. 1749 unit + 27 e2e verde.
- [x] 7.3 (tras `/opsx:archive`) `/business-rules:promote` para cristalizar las 4 reglas nuevas declaradas (`business-partner` ×2, `partner-contact` ×2) en el catálogo.
