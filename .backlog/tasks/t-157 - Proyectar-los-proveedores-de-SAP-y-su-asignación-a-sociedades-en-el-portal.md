---
id: T-157
title: Proyectar los proveedores de SAP y su asignación a sociedades en el portal
status: In Progress
assignee: []
created_date: '2026-09-18 20:56'
updated_date: '2026-10-08 19:11'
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
- backend/src/@api/partner/, backend/src/@app/partner/, backend/src/@bridges/partner/, cliter/partner/ (removal)
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El proyector crea el proveedor con el mismo servicio de provisión IAM del alta manual, y un proveedor existente se actualiza sin crear otro tenant
- [ ] #2 La asignación a sociedades casa el company code de SAP con el código SAP de legal-entity; un company code sin sociedad se ignora y queda en el log
- [ ] #3 Se verifica contra el SAP de IAG7 si un cambio de asignación a sociedad actualiza la fecha de cambio de la cabecera; si no, el proyector declara su propio sondeo de esa entidad
- [ ] #4 La baja llega como bloqueo o marca de archivado y deja el proveedor inactivo, sin borrarlo
- [ ] #5 Se mide la emisión del token de una cuenta de back-office con miles de tenants hijos y el resultado queda en la tarea
- [ ] #6 Una factura bloqueada sin proveedor se re-identifica cuando llega su proveedor
- [ ] #7 El proyector trae la razón social y la dirección del proveedor con to_BusinessPartnerAddress y las guarda en partner-address
- [ ] #8 Los datos sincronizados son editables en el portal bajo la responsabilidad del usuario: ningún campo se bloquea, y un cambio posterior de ese proveedor en SAP sobrescribe la edición local, con test que lo prueba
- [ ] #9 Las direcciones de SAP se casan por externalId: una existente se actualiza, una nueva se crea, y una dirección creada a mano, sin externalId, nunca se toca ni se borra
- [ ] #10 La sincronización actualiza el maestro y nunca los datos de proveedor copiados en las facturas
- [ ] #11 Con SAP_EVENT_PROJECTOR_TOKEN ya resuelto por el proyector de business-partner-portal, se elimina el módulo Partner sin dejar rastro: @api/partner, @app/partner, @bridges/partner, cliter/partner, business-partner-projector.bridge.ts, sus entradas en graphql.ts, bridges.module.ts y aurora-drizzle-schema.spec.ts, sus tablas con una migración, y su bounded context y permisos en IAM; el backend arranca y la búsqueda de partner-replica no devuelve nada
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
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
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-28 22:22
---
T-210 añade a business-partner la columna purchasesFiscalPositionId (posición fiscal de compras por defecto), propia del portal. La proyección de proveedores desde SAP no debe escribirla ni borrarla: si actualiza la fila entera, conserva ese campo, y el test de la proyección lo comprueba.
---
<!-- COMMENTS:END -->
