---
id: T-157
title: Proyectar los proveedores de SAP y su asignación a sociedades en el portal
status: Done
assignee: []
created_date: '2026-09-18 20:56'
updated_date: '2026-10-09 18:27'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-19
dependencies:
  - T-156
  - T-131
  - T-171
  - T-252
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: feature
ordinal: 35001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el PRD IAG7 (F11) mantiene el maestro de proveedores del portal desde SAP, con la asignación de cada Business Partner a sus sociedades. El proyector existente escribe en partner/partner-replica, otra vista de otro contexto.
Evidencia: BusinessPartnerProjector vive en @bridges/partner/; decisión del propietario del 2026-09-18: todo proveedor tiene su IamTenant, también el sincronizado.
Hecho cuando: un Business Partner con rol de proveedor creado o cambiado en SAP aparece en business-partner con su CIF, su tenant y sus sociedades.

Test command: pnpm --filter aurora-back test business-partner-portal

Files to touch:
- backend/src/@bridges/business-partner-portal/
- backend/src/@app/business-partner-portal/shared/
- backend/src/@bridges/bridges.module.ts
- backend/src/@bridges/providers/business-partner-projector.bridge.ts
- backend/src/@api/partner/, backend/src/@app/partner/, backend/src/@bridges/partner/, blueprint/partner/ (removal)
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El proyector crea el proveedor con el mismo servicio de provisión IAM del alta manual, y un proveedor existente se actualiza sin crear otro tenant
- [x] #2 La asignación a sociedades casa el company code de SAP con el código SAP de legal-entity; un company code sin sociedad se ignora y queda en el log
- [x] #3 Se verifica contra el SAP de IAG7 si un cambio de asignación a sociedad actualiza la fecha de cambio de la cabecera; si no, el proyector declara su propio sondeo de esa entidad
- [x] #4 La baja llega como bloqueo o marca de archivado y deja el proveedor inactivo, sin borrarlo
- [x] #5 Se mide la emisión del token de una cuenta de back-office con miles de tenants hijos y el resultado queda en la tarea
- [x] #6 Una factura bloqueada sin proveedor se re-identifica cuando llega su proveedor
- [x] #7 El proyector trae la razón social y la dirección del proveedor con to_BusinessPartnerAddress y las guarda en partner-address
- [x] #8 Los datos sincronizados son editables en el portal bajo la responsabilidad del usuario: ningún campo se bloquea, y un cambio posterior de ese proveedor en SAP sobrescribe la edición local, con test que lo prueba
- [x] #9 Las direcciones de SAP se casan por externalId: una existente se actualiza, una nueva se crea, y una dirección creada a mano, sin externalId, nunca se toca ni se borra
- [x] #10 La sincronización actualiza el maestro y nunca los datos de proveedor copiados en las facturas
- [x] #11 Con SAP_EVENT_PROJECTOR_TOKEN ya resuelto por el proyector de business-partner-portal, se elimina el módulo Partner sin dejar rastro: @api/partner, @app/partner, @bridges/partner, blueprint/partner, business-partner-projector.bridge.ts, sus entradas en graphql.ts, bridges.module.ts y aurora-drizzle-schema.spec.ts, sus tablas con una migración, y su bounded context y permisos en IAM; el backend arranca y la búsqueda de partner-replica no devuelve nada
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
Nota de T-142 (2026-10-06): al volcar un proveedor en la factura, si tiene dirección BILLING con isActive = true, el volcado escribe esa dirección y sustituye la que leyó el OCR; si no tiene, la cabecera mantiene la del OCR. Con varias BILLING activas se usa la primera; recomendación: ordenar por isPrimary y después por rowId. Falta decidir cómo se cuadra con la dirección del OCR. Escribir los proveedores a través de los handlers del maestro: el listener de T-142 libera las facturas bloqueadas con sus eventos created/updated.

## Mapeo SAP→portal medido contra el S/4 de IAG7 (2026-10-08, 4.201 proveedores)

- Proveedor: `Supplier` no vacío (todos con rol FLVN00). Razón social: `BusinessPartnerFullName` con trim (SAP antepone un espacio).
- CIF (`tin`): `to_BusinessPartnerTax`, prioridad ES1 > ES0 > tipo terminado en 0 > el primero; nulo si no hay. Medido: 82 sin número, 4.054 con uno, 65 con dos (60 ES0+ES1 = mismo CIF; 4 ES1+DE1; 1 FR1+FR0). Decidido con el propietario.
- Sociedades: `to_Supplier/to_SupplierCompany.CompanyCode` (I001…I010) contra `legal-entity.externalId`; casa con todas las coincidencias; sin sociedad = log.
- Baja: `BusinessPartnerIsBlocked` o `IsMarkedForArchiving` → `IamTenant.isActive = false`.
- Dirección: solo la de uso `XXDEFAULT` (cada proveedor tiene exactamente una; las otras 4.096 no tienen uso), como BILLING principal, `externalId = AddressID`, país por ISO alfa-2. Incompleta (76 sin calle, 60 sin ciudad; 64 proveedores sin ninguna completa) o país `ZZ` = no se proyecta y queda en el log. Decidido con el propietario.
- Áreas administrativas 1/2/3 = null: `Region` solo tiene valor en 24 de 4.201 direcciones, con código INE (`28`, `08`) frente al ISO 3166-2 local (`ES-M`); County/District/CityCode vacíos en todas. Decidido con el propietario.
- Expand necesario: `to_BusinessPartnerTax,to_BusinessPartnerAddress/to_AddressUsage,to_Supplier/to_SupplierCompany` (el expand anidado funciona en IAG7).
- CA #3 pendiente: el propietario pide a IAG7 el 2026-10-09 un cambio de sociedad en el BP 1000000 para medir si mueve `LastChangeTime`.

CA #3 verificado 2026-10-09 contra el S/4 de IAG7: IAG7 quitó las sociedades I003 e I006 del proveedor 1000000 (queda con I001, I002, I004 e I005). La cabecera A_BusinessPartner('1000000') pasó a LastChangeDate 2026-10-09 y LastChangeTime 09:43:56 UTC (LastChangedByUser CB9980000120), 43 s antes de la consulta. El sondeo delta filtra por LastChangeDate/LastChangeTime de la cabecera, así que recoge el cambio de sociedad. Sonda: scratchpad sap-ca3.mjs (solo GET).

CA #11 hecho en caa8d4c6c: borrados @api/@app/@bridges/blueprint partner, business-partner-projector.bridge.ts y SAP_EVENT_PROJECTOR_TOKEN (sin proveedor; el worker descubre los projectors por @Handler). Migraciones 20261009095428_drop-partner-replica (solo DROP TABLE partner_partner_replica) y 20261009095441_purge-partner-rows (7 permisos partner.*, 0 enlaces a roles, 1 bounded context). El backend arranca (test/app.e2e-spec.ts en verde con DATABASE_MIGRATE_ON_BOOT=false, para no tocar la BD compartida). Búsqueda de partner-replica: vacía en backend/src, frontend/src, blueprint y openspec/specs; solo queda un fixture sintético del CLI y la historia (migraciones, archivo). Dos jueces: sin defectos en código ni migraciones.

CA #5 medido 2026-10-09 en local tras el ciclo completo (sondeo SAP de IAG7 y proyección con el backend de la rama): 4.131 proveedores proyectados como tenants hijos del tenant padre configurado. La cuenta de back-office ADMINd (hasAddChildTenants) con ese padre asignado resuelve 4.154 dTenants. AccountLoader.loadById con las opciones de emisión de token (refresco de permisos y tenants en modo strict): 48 ms la primera llamada en frío, de 19 a 21 ms las siguientes; sin refresco, de 7 a 8 ms. El JWT solo lleva sub, jti y client_id: dTenants no viaja en el token, así que su tamaño no crece con los tenants. Hallazgo de configuración local: el tenant padre configurado no existía en iam_tenant (parent_id sin FK); se creó IAG7 Proveedores con ese id y se asignó a ADMINd. Fallos esperables del ciclo: 37 proveedores sin sociedad local (solo existen I001 e I002) y 33 BP de categoría 3 sin ningún nombre en SAP.

Evidencia de los CA #1, #2, #4 y #6 a #10 (2026-10-09). Dos jueces ciegos confirmaron cada criterio con código y test, en `shared/sap-supplier-projection/business-partner-portal-sap-supplier-projection.service.ts` (S) y su spec (T):
- #1: alta con el create handler y `provisionTenantForBusinessPartnerCreate` (S:153-167); un proveedor existente pasa por el update handler sin tenant nuevo (S:170-176; T:229-251, 292-301).
- #2: `CompanyCode` contra `legal-entity.externalId`; un código desconocido queda en el log (S:128-143; T:382-413).
- #4: `isActive = !BusinessPartnerIsBlocked && !IsMarkedForArchiving` (parser:153); el evento Deleted solo desactiva el tenant (S:101-112; T:369-378, 626-651).
- #6: toda escritura pasa por los handlers del maestro con @EmitEvent created/updated, que escucha el listener de T-142 (T:278-282, 300).
- #7: razón social = nombre del tenant; dirección XXDEFAULT en partner-address (T:442-471).
- #8: ningún campo bloqueado; SAP sobrescribe la edición local (T:353-359 tin, 515-523 dirección).
- #9: casa por externalId = AddressID; una dirección sin externalId nunca se toca (T:501-566).
- #10: la proyección no importa ningún escritor de facturas (T:654-665).
- Comentario #1: purchasesFiscalPositionId nunca se envía; el test usa el update handler real (T:339-351).
Corrección del juicio (005fde1d5): una XXDEFAULT nueva que no se puede proyectar ya no desactiva la dirección SAP anterior, con test; CONTEXT.md corregido: un proveedor sin sociedad falla su fila y, tras maxAttempts, solo vuelve cuando SAP lo cambia. Re-juicio aprobado.
En INFO, sin incidente: el update de un proveedor sin cambios emite `updated` igualmente (solo en la ventana de solape o en una recarga completa) y la carrera teórica entre el camino de eventos y el sondeo.
Puertas: 89 ficheros y 1.133 tests (business-partner-portal + sap-integration); Prettier limpio en el diff (graphql.ts ya venía sin formato de main); barrels sin avisos en la rama; espejo sincronizado; test:packager 304/304; cli:test 3.614 en verde.

PR #430 abierto contra main (https://github.com/avvale/aurora-catalyst/pull/430). Tras el rebase sobre main, la retirada de partner es el commit e924e7fea (antes caa8d4c6c).

## Registro de ejecución

- **Modo:** supervisada — etiqueta mode:supervised; escribe en IAM (provisión de tenants) y retira un bounded context con migraciones
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido
- **Fallos de entorno:** ninguno de los tipos medidos; la primera sesión se perdió por un reinicio del equipo y se retomó desde el worktree
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #430
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-28 22:22
---
T-210 añade a business-partner la columna purchasesFiscalPositionId (posición fiscal de compras por defecto), propia del portal. La proyección de proveedores desde SAP no debe escribirla ni borrarla: si actualiza la fila entera, conserva ese campo, y el test de la proyección lo comprueba.
---

created: 2026-10-09 18:27
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
