# Spec Delta

## ADDED Requirements

### Requirement: Operaciones expuestas por partner-address
El módulo `partner-address` SHALL exponer solo sus operaciones estándar (paginate, get, find, find-by-id, create, update-by-id y delete-by-id), en GraphQL y en REST, guardadas por los permisos `businessPartnerPortal.partnerAddress.*`. El módulo SHALL NOT exponer variantes con alcance de tenant mientras no exista un flujo del portal del proveedor que las implemente.

#### Scenario: Las operaciones estándar siguen disponibles
- **WHEN** un usuario con los permisos de `partner-address` crea, edita, consulta o borra una dirección desde la ficha del proveedor
- **THEN** la operación estándar correspondiente persiste o devuelve los datos de la dirección

#### Scenario: Las variantes de tenant no existen
- **WHEN** se inspeccionan el esquema GraphQL y las rutas REST del módulo `partner-address`
- **THEN** no existe ninguna operación `businessPartnerPortal*PartnerAddressTenant` ni ninguna ruta `business-partner-portal/partner-address/tenant/*`

## REMOVED Requirements

### Requirement: Exclusión de partner-address en fase 1
**Reason**: Describe la fase 1. El módulo `partner-address` está generado y conectado a la ficha del proveedor desde T-171, así que el requisito contradice el sistema actual.
**Migration**: Ninguna. El requisito «Operaciones expuestas por partner-address» describe lo que el módulo expone.
