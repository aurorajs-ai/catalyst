## MODIFIED Requirements

### Requirement: Seed del bounded context, procesos, permisos y key-value
El módulo del BC SHALL declarar el bounded context `ProductionPlanning` (UUID fijo) y los permisos por módulo/operación (incluidos los accesos especiales `operatorAccounts.get`, `accountProductionOrderPosition.{create,delete}`, `planner.{access,get}`, `productionDashboard.{access,get}`) mediante un `BoundedContextDeclaration` construido desde `@app/production-planning/production-planning.seed.ts`; con IAM instalado, el colector de IAM los registra al arrancar. El seeder del BC SHALL crear los 11 `process` con IDs fijos consumidos por las constantes de `shared/process.ts` y el key-value `productionPlanning.operatorAccount.roleId` con `value: null`, sin inyectar ningún port de `@bridges/iam`. La asignación de permisos a roles es manual vía panel IAM (convención del proyecto).

#### Scenario: Seed idempotente del BC
- **WHEN** la aplicación arranca dos veces con IAM instalado
- **THEN** existen el bounded context, los 11 procesos con sus IDs fijos, los permisos y el key-value con valor nulo, y el segundo arranque no duplica registros

#### Scenario: El seeder no depende de IAM
- **WHEN** se inspecciona `backend/src/@api/production-planning/production-planning.seeder.ts`
- **THEN** inyecta `TOOLS_KEY_VALUE_SEEDER` y el handler de procesos, y no importa nada de `@bridges/iam`
