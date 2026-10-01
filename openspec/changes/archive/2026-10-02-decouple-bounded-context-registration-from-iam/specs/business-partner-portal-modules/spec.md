## MODIFIED Requirements

### Requirement: Permisos y key-values sembrados
El módulo del BC SHALL declarar el bounded context y sus permisos por módulo/operación mediante un `BoundedContextDeclaration` construido desde `@app/business-partner-portal/business-partner-portal.seed.ts`; con IAM instalado, el colector de IAM los registra al arrancar. El seeder del BC SHALL sembrar solo los 3 key-values de configuración `businessPartnerPortal.iamProvisioning.parentTenantId`, `businessPartnerPortal.iamProvisioning.oAuthClientId` y `businessPartnerPortal.iamProvisioning.contactRoleId` con `value: null` (los valores reales se fijan por entorno; los consume el follow-up `add-bpp-iam-provisioning`), sin inyectar ningún port de `@bridges/iam`. La asignación de permisos a roles es manual vía panel IAM (convención del proyecto).

#### Scenario: Seed idempotente del BC
- **WHEN** la aplicación arranca dos veces con IAM instalado
- **THEN** existen el bounded context, los permisos de los 9 módulos y los 3 key-values con valor nulo, y el segundo arranque no duplica registros

#### Scenario: El seeder no depende de IAM
- **WHEN** se inspecciona `backend/src/@api/business-partner-portal/business-partner-portal.seeder.ts`
- **THEN** solo inyecta `TOOLS_KEY_VALUE_SEEDER` y no importa nada de `@bridges/iam`
