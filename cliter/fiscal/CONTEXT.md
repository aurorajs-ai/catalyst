# Fiscal

## Purpose

Catálogo fiscal: grupos de impuestos, impuestos mapeados a SAP y posiciones fiscales que las facturas
de otros bounded contexts referencian para traducir lo que dice una factura (un porcentaje, un tipo de
impuesto) al código de impuesto SAP con el que se contabiliza. El BC posee solo el catálogo; las
facturas y sus líneas de impuesto viven en los BCs que lo referencian.

**Qué pertenece a este BC:**

- El catálogo en sí: grupos de impuestos, impuestos, posiciones fiscales y la relación m2m
  impuesto↔posición.
- Reglas fiscales futuras que operen sobre el catálogo mismo (p. ej. validar que una posición fiscal
  referenciada desde fuera exista y esté activa).

**Qué NO pertenece a este BC:**

- Las facturas y sus líneas de impuesto (viven en `business-partner-portal` y en cualquier otro BC que
  las consuma).
- Cualquier lógica de matching automático entre lo leído de una factura y una fila del catálogo
  (T-148 la implementará en su propio BC, llamando al catálogo a través de un puerto).
- Cualquier campo de deducibilidad: la factura de proveedor no declara si un impuesto es deducible,
  eso lo decide la contabilización en SAP. Desviación deliberada respecto al PRD F6/F10 original.

## Modules

| Module        | Aggregate         | Responsibility                                                                                                                                                                                                             |
| ------------- | ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tax-group`   | FiscalTaxGroup     | Catálogo maestro de grupos de impuestos (IVA, IVA_RE, IGIC, IPSI, IRPF, OTHER...). Cada impuesto pertenece a exactamente un grupo; el grupo organiza el selector de impuestos de una línea de factura en secciones.       |
| `tax`         | FiscalTax          | Catálogo de los impuestos que la empresa contabiliza en SAP, cada uno mapeado a su código SAP mediante `externalId`. NO es un registro legal de tipos impositivos por país: refleja los códigos ya configurados en SAP. Territorio opcional (`administrativeAreaLevel1Id`) para impuestos que solo aplican en parte de un país y comparten código ISO con la península (IGIC en Canarias, IPSI en Ceuta y Melilla, IVA regional de Madeira y Azores); vacío significa "todo el país". Sin campo de deducibilidad (ver arriba). |
| `position`    | FiscalPosition     | Catálogo maestro de posiciones fiscales: la relación fiscal entre la empresa y la otra parte de una factura (empresa nacional, empresa intracomunitaria, empresa extracomunitaria, inversión del sujeto pasivo, profesional con retención...). Decide el tratamiento fiscal de la factura. |
| `tax-position`| FiscalTaxPosition  | Pivot m2m entre `tax` y `position`: las posiciones fiscales para las que cada impuesto es elegible. Declarado como campo `positions` en `tax.aurora.yaml`, siguiendo el canon de `iam/role.aurora.yaml`.                  |

## Dependencies

### Uses (imports from)

- **common/country**: país que grava el impuesto (`fiscal/tax.countryId`, `avoidConstraint: true`).
- **common/administrative-area-level-1** (opcional): territorio del país donde aplica el impuesto
  (`fiscal/tax.administrativeAreaLevel1Id`, `avoidConstraint: true`), para impuestos que solo aplican
  en parte de un país (IGIC, IPSI, IVA regional de Madeira/Azores). NULL significa "todo el país".
  Ambas son las únicas relaciones cross-BC declaradas hoy — persistencia declarativa (HR-BRIDGES-002,
  excepciones E1/E2: import solo de `common`'s `domain/`, relación en `crossBcRelations`), no una
  dependencia de comportamiento.

### Used by (consumidores planeados)

- **T-125** (business-partner-portal, cabecera de factura → posición fiscal): la cabecera referenciará
  `fiscal/position` para clasificar la operación de la factura.
- **T-126** (business-partner-portal, tabla hija de impuesto por línea de factura): cada línea
  referenciará `fiscal/tax` con FK nullable.
- **T-127** (desglose de impuestos): el desglose de impuestos de una factura referenciará `fiscal/tax`
  con FK nullable.
- **T-148** (reglas de matching): un BC futuro de reglas de matching LLAMARÁ al catálogo — no una
  relación de persistencia sino una dependencia de comportamiento — por lo que necesita un puerto
  propio bajo `@bridges/fiscal/` (HR-BRIDGES-002), nunca un import directo de `@app/fiscal`.
- **T-210** (posición fiscal de compras por defecto del socio comercial): `business-partner-portal`
  declarará una relación hacia `fiscal/position`.
- **T-211** (validaciones fiscales de la sociedad): `business-partner-portal/legal-entity` consumirá
  el catálogo para validar su configuración fiscal.

## Technical Notes

### Aggregate Roots

- `FiscalTaxGroup` — catálogo independiente
- `FiscalTax` — catálogo independiente, con relaciones hacia `taxGroup`, `country`,
  `administrativeAreaLevel1` y `positions`
- `FiscalPosition` — catálogo independiente
- `FiscalTaxPosition` — pivot m2m entre `FiscalTax` y `FiscalPosition`, sin FK real
  (`avoidConstraint: true` en ambas claves)

### Security

- OAuth habilitado en todos los módulos (`hasOAuth: true`)
- Auditing habilitado (`hasAuditing: true`)
- Sin multi-tenancy (`hasTenant: false`): el catálogo fiscal es global a la instalación, no por tenant

### Excluded Operations

Los tres catálogos (`tax-group`, `tax`, `position`) excluyen las mismas operaciones avanzadas:
`count`, `createBatch`, `getRaw`, `max`, `min`, `sum`, `updateAndIncrement`, `upsert`. El pivot
`tax-position` excluye esa misma lista SIN `createBatch` (`count`, `getRaw`, `max`, `min`, `sum`,
`updateAndIncrement`, `upsert`), siguiendo el canon de `iam/role`.

## Origin

Este BC nace de un intento anterior de modelar el catálogo dentro de `business-partner-portal`
(PR #339, cerrada), conservado en el tag `backup/T-124-bpp-catalog`. El catálogo se extrajo a su
propio BC porque tiene lenguaje, dueño y ritmo de cambio propios, y porque IAG7 (su único consumidor
previsto hoy) todavía no está desplegado (T-160): separarlo ahora no cuesta más que la generación del
nuevo BC, mientras que hacerlo después del despliegue costaría una migración de renombrado de tabla y
de permisos en cada base de datos ya desplegada. `fiscal/position` sustituye al catálogo de
clasificación de operaciones que `business-partner-portal` tenía antes de esta migración.
