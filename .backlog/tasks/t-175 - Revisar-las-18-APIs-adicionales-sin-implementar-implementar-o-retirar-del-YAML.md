---
id: T-175
title: >-
  Revisar las 18 APIs adicionales sin implementar: implementar o retirar del
  YAML
status: Done
assignee: []
created_date: '2026-09-20 14:54'
updated_date: '2026-10-05 12:52'
labels:
  - 'lane:frontier'
  - 'mode:supervised'
  - 'bc:iam'
  - 'tier:complex'
  - 'path:sdd'
dependencies: []
references:
  - T-174
priority: medium
type: spike
ordinal: 52001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: 18 handlers de additionalApis declaradas en el YAML siguen como andamio, con el cuerpo "TODO: implement business logic" y una respuesta vacía. Entre ellas hay flujos de cuenta de iam: forgot-password, reset-password, check-password-me y update-me. El lint del backend falla por sus 59 parámetros sin usar (no-unused-vars es error), así que una variable muerta nueva queda enterrada entre ellos.
Evidencia: pnpm back:lint sale con código 1 y 59 errores, el 100 % dentro de esos 18 ficheros (medido en T-174, 2026-09-20). Reparto: 9 en business-partner-portal (partner-contact x5, supplier-document x4), 8 en iam (account x3, role x1, tenant x2, user x2), 1 en common (country/administrative-areas).
Hecho cuando: cada una de las 18 APIs está implementada o retirada de su YAML, y pnpm back:lint sale con código 0.

Test command: pnpm --filter aurora-back test

Files to touch:
- backend/src/@app/business-partner-portal/partner-contact/application/
- backend/src/@app/business-partner-portal/supplier-document/application/
- backend/src/@app/iam/account/application/
- backend/src/@app/iam/role/application/
- backend/src/@app/iam/tenant/application/
- backend/src/@app/iam/user/application/
- backend/src/@app/common/country/application/
- blueprint/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Existe una decisión escrita para cada una de las 18 APIs: implementar o retirar del YAML
- [x] #2 Los cuatro flujos de cuenta de iam (forgot-password, reset-password, check-password-me, update-me) no devuelven una respuesta vacía a un cliente
- [x] #3 Ningún handler del backend conserva el cuerpo TODO: implement business logic
- [x] #4 pnpm back:lint sale con código 0
- [x] #5 Las lecturas -tenant de supplier-document (tenant/paginate y tenant/find-by-id) no devuelven documentos de otro tenant ni documentos sin tenant (tenantId null desde T-128), con test e2e que falla si se quita el filtro
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Sesión interactiva 2026-09-20. Decisión del dueño: conservar las 18 APIs en el YAML; ninguna se retira. Cada una se implementa cuando se migre su flujo desde el legacy. Motivo: cubren funcionalidad que el legacy sí usaba y que aquí aún no está migrada; borrarlas sería perder el contrato declarado.

Medido en aurora-back (legacy): forgot-password tiene un handler de 116 líneas sin TODO, reset-password 69, inherit-permissions-role 70, check-password-me 20; 29 ficheros del frontend legacy llaman a estas operaciones. Sin medir: los handlers with-tenant-constraint y los del portal en el legacy (la búsqueda por nombre de fichero no los localizó).

Medido en este repositorio (rama task/T-175, sin cambios de código): las 18 existen con el reparto descrito; pnpm back:lint da 59 errores no-unused-vars, todos en esos 18 ficheros. Corrección a la descripción: forgot-password y reset-password viven en iam/user, no en iam/account. Único consumidor presente: el adaptador de autenticación del frontend (authentication-aurora-adapter.service.ts:100 y :105), hoy con return of(true). Los resolvers de forgot-password y reset-password declaran Auth iam.user.update, que exige sesión; ese contrato no sirve para quien olvidó la contraseña. check-password-me no declara argumento de contraseña. Los tres with-tenant-constraint (account x1, tenant x2) no llevan TenantConstraint ni CurrentAccount en el resolver; la primitiva ya existe en core-back desde T-65 y la brecha de lectura entre tenants que midió T-26 sigue abierta en cuentas. Los 5 resolvers tenant de partner-contact ya llevan TenantConstraint y CurrentAccount; sus handlers tuvieron cuerpo en bbfff3796 y se revirtieron en beffb8686. Los 4 resolvers tenant de supplier-document no llevan ninguno de los dos; create y delete-by-id tipan el payload con el DTO de update-by-id.

Consecuencia: el criterio pnpm back:lint con código 0 no se puede cumplir retirando APIs; solo se cumple cuando las 18 tengan cuerpo. La tarea vuelve a To Do sin cambios de código.

Criterio 5 recibido de T-128 el 2026-09-21 por decisión del propietario. En T-128 no se podía probar: las dos lecturas -tenant son andamios que devuelven siempre una lista vacía, y un e2e sobre ellas pasa con el fallo presente o sin él. T-128 hace opcionales tenantId y businessPartnerId, así que la implementación de estas lecturas debe excluir las filas sin tenant.

Hallazgo de security-review de T-128 (2026-09-22), para decidir al implementar los endpoints -tenant de supplier-document o al configurar el rol del portal: la subida del proveedor (upload-files-tenant) exige businessPartnerPortal.supplierDocument.update, el mismo permiso que el update-by-id de administración, que no filtra por tenant. Un rol de portal con ese permiso podría editar cualquier documento cuyo id conozca, incluidos los que no tienen tenant; con la guarda de escritura única de ocrData (BR-BPP-SUPPLIER-DOCUMENT-005), una primera escritura hostil quedaría fija. Medido hoy en la base de datos de desarrollo: solo Administrator tiene permisos de supplier-document. Anterior a T-128 (commit 8b7857011).

Sesión interactiva 2026-10-05. Reclasificada a tier:complex, path:sdd (7 decisiones abiertas, 3 sobre autorización). Medido hoy: quedan 14 andamios; los cuatro flujos de cuenta ya los implementaron otras tareas (check-password-me ya no existe; existe change-password-me). Decisión del dueño, que sustituye a la del 2026-09-20: se retira del YAML toda API sin necesidad medida hoy y se vuelve a declarar cuando se migre su flujo. Motivo: el contrato que se conservaba lo inventó el CLI, no es el del legacy. Se implementan solo tenant/paginate y tenant/find-by-id de supplier-document, con @TenantConstraint nullable:false y permisos propios businessPartnerPortal.tenantSupplierDocument.{access,get,create}; upload-files-tenant pasa a tenantSupplierDocument.create (cierra el hallazgo de T-128). Se retiran las otras 12: partner-contact tenant x5 (los estándar ya filtran por tenant), supplier-document tenant create y delete-by-id, administrative-areas, los tres with-tenant-constraint de iam e inherit-permissions-role. La brecha de lectura de cuentas de T-26 está en el paginate estándar y queda fuera. Cambio OpenSpec: resolve-scaffold-additional-apis.

Evidencia de los criterios (2026-10-05, rama task/T-175). 1: design.md D1 de openspec/changes/resolve-scaffold-additional-apis decide las 14 APIs; las otras 4 de las 18 las implementaron a3c75a88d, c024f4906 y d7b2c6ed8 (check-password-me desaparece en d7b2c6ed8). 2: forgot-password (iam-forgot-password-user.handler.ts:33-64), reset-password (iam-reset-password-user.handler.ts:48-80), update-me (iam-update-me-account.handler.ts:59-137) y change-password-me (iam-change-password-me-account.handler.ts:35-83) tienen cuerpo real y devuelven true o la cuenta. 3: grep -rl 'TODO: implement business logic' backend/src no devuelve nada. 4: pnpm back:lint sale con 0. 5: supplier-document-tenant-scoping.e2e-spec.ts, 22/22 en verde; con @TenantConstraint comentado en los 4 transportes, 9/13 en rojo (paginate devolvió los documentos del tenant B y sin tenant). Puertas: conformidad con la spec, /security-review (1 HIGH corregido: relations anidadas), judgment-day en 3 rondas (1 CRITICAL corregido: relación dentro de where como oráculo; lista permitida) y /code-review high (notes ocultas al proveedor; permiso .access retirado). La causa raíz en core-back queda en T-241. Fallo previo de la suite unitaria (aurora-drizzle-schema.spec.ts) corregido aparte en la PR #398.

DoD: suite unitaria 3399/3400 (el fallo de aurora-drizzle-schema.spec.ts ya existía en main; corregido en la PR #398). Prettier pasa en los ficheros escritos a mano; src/@api/graphql.ts es código generado que ya no pasaba Prettier en la base. hr:lint-barrels: 94 avisos previos, ninguno en ficheros de este diff. PR #400 abierta a main.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #400
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-05 12:52
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
