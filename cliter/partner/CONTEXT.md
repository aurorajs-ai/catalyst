# Partner

## Purpose

BC de réplica de datos maestros de partners externos (inicialmente BusinessPartner
de SAP S/4HANA). Proporciona una vista local y consultable de los datos de partners
sin acoplamiento directo a SAP. Los módulos Aurora consumen datos de partner a
través de este BC en lugar de llamar a SAP directamente.

La réplica se alimenta mediante proyección dirigida por eventos desde el BC
`sap-integration`. El projector `BusinessPartnerProjector` vive en
`@bridges/partner/` y escribe en este BC.

## Modules

| Module            | Aggregate              | Responsibility                                                                                                                                                                            |
| ----------------- | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `partner-replica` | PartnerPartnerReplica  | Réplica columnar de BusinessPartner SAP. Campos mínimos: clave SAP (businessPartner, UNIQUE), nombre, active (derivado de flags SAP), ciudad y país de dirección, syncedAt. Backend-only. |

## Key Design Decisions

- **D9**: Borrado = marcar-inactivo (`active=false`). No soft-delete genérico.
- **D6**: Projector en `@bridges/partner/`, no en `@app/partner/`.
- `businessPartner` (clave SAP) es UNIQUE → habilita upsert idempotente.
- `active = !BusinessPartnerIsBlocked && !IsMarkedForArchiving` (mapeado en project()).

## Dependencies

### Used by (potential consumers)
- Cualquier módulo Aurora que necesite datos de partner sin llamar a SAP.
- `@bridges/partner/` — BusinessPartnerProjector escribe en la réplica.
