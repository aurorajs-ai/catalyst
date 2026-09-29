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
- **business-partner-portal/purchase-invoice-position-tax** (tabla hija de impuestos por línea de factura):
  `taxId` referencia `fiscal/tax` con FK nullable y `avoidConstraint: true`.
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

## Catálogo por defecto (seed)

`FiscalCatalogSeeder` (`backend/src/@app/fiscal/shared/services/fiscal-catalog.seeder.ts`) siembra
en el arranque un catálogo fiscal por defecto para España, Portugal e Italia, compras y ventas, con
sus territorios fiscales. Siembra ÚNICAMENTE cuando el catálogo está vacío: comprueba si existe al
menos una fila de `FiscalTaxGroup` (con un handler generado de lectura, `limit: 1`, sin SQL manual);
si existe, no crea nada y registra una línea de log. La comprobación mira ÚNICAMENTE
`FiscalTaxGroup`: mientras quede al menos un grupo, el seeder no toca nada — un impuesto, una
posición o un enlace impuesto↔posición que la instalación borre (el pivot no tiene `isActive`) o
renombre queda así, y una futura ampliación del catálogo por defecto tampoco llega. Si la
instalación borra TODOS los grupos de impuestos, la comprobación vuelve a ver el catálogo vacío y
el siguiente arranque siembra de nuevo — y falla por conflicto de id si alguna posición o impuesto
con el mismo id literal sigue en la base (borrar solo los grupos no reinicia el catálogo por sí
solo). Todo el primer seed corre dentro de UNA
transacción de Drizzle (los handlers de creación generados aceptan
`repositoryOptions.transaction`, igual que el flujo de `HubCreateAppHandler`), así que un fallo a
mitad de siembra deja el catálogo VACÍO y el siguiente arranque reintenta limpio, en vez de dejar un
catálogo a medias que la comprobación de vacío ignoraría en el siguiente arranque. País y región se
resuelven ANTES de la primera escritura: si falta uno, el arranque falla nombrándolo, sin abrir la
transacción y sin escribir nada.

Cada id (grupo, posición, impuesto) es un LITERAL fijo, nunca generado en tiempo de ejecución:
`uuidv5` de `fiscal.<módulo>.<code>` (`taxGroup` | `position` | `tax`) bajo el namespace del proyecto
`3eb6ecd7-2f06-4d41-934c-3f813c96982a` — el mismo que usan `boundedContexts`/`permissions` de
`fiscal.seed.ts` y `reportCategories` de `reporting.seed.ts`. El pivot mantiene su clave compuesta
`(taxId, positionId)`; no tiene id propio.

**Qué incluye:**

- Grupos: `VAT`, `VAT_RE` (recargo de equivalencia), `IGIC`, `WITHHOLDING`, `OTHER`.
- Las 9 posiciones fiscales del enunciado (`NATIONAL_COMPANY`, `..._REVERSE_CHARGE`,
  `INTRA_COMMUNITY_COMPANY`, `EXTRA_COMMUNITY_COMPANY`, `PROFESSIONAL_WITH_WITHHOLDING`,
  `LANDLORD_WITH_WITHHOLDING`, `NATIONAL_CONSUMER`, `EXTRA_COMMUNITY_CONSUMER`,
  `RETAILER_EQUIVALENCE_SURCHARGE`).
- España: IVA 21/10/4, exento, intracomunitario, ISP (inversión del sujeto pasivo), exportación
  (ventas), importación de servicios (compras), recargo de equivalencia 5,2/1,4/0,5 (ventas), IRPF
  15/7/1/2 (compras), retención de alquiler 19 (compras). Canarias (ES-CN, grupo IGIC): 7/3/0, exento,
  ISP.
- Portugal: IVA continental 23/13/6, exento, intracomunitario, autoliquidação, exportación,
  importación de servicios, retención de alquiler 25. Madeira (PT-MA): 22/12, exento. Açores (PT-AC):
  16/9/4, exento. Portugal NO lleva retención profesional (ver exclusiones).
- Italia: IVA 22/10/5/4, esente, intracomunitario, inversione contabile, non imponibile
  (exportación), importación de servicios, ritenuta 20 (compras).
- Suplido/pass-through (grupo `OTHER`, categoría `PASS_THROUGH`) en los tres países, compras y ventas.
- 84 filas de `FiscalTax` en total, cada una con su fila de pivot hacia cada posición fiscal elegible
  según la categoría (regla única, igual en los tres países — ver el código fuente para la tabla
  categoría → posiciones).
- `externalId` (código de impuesto SAP) se deja vacío en las 84: es una decisión de instalación, no
  parte del catálogo por defecto.

**Qué NO incluye (deliberado):**

- IPSI (Ceuta y Melilla) — ninguna fila, en ningún tipo.
- IGIC al 9,5/15/20 — tipos no validados por el propietario del dato.
- Retención profesional de Portugal (IRS categoría B, 23%) — no validada.
- Tipo reducido de Madeira (5% o 4%, sin confirmar cuál) — no validado.

Estas cuatro exclusiones son tipos que el propietario marcó explícitamente como **no validados**: se
dejan fuera para que una instalación los cree desde la UI únicamente después de que un asesor fiscal
confirme el tipo exacto — sembrarlos con un valor adivinado sería peor que no tenerlos.

- OSS (ventas UE a consumidor final), importación de bienes con DUA, intracomunitario sin VIES, y el
  desglose de intracomunitario en bienes/servicios quedan fuera de este catálogo por decisión de
  producto (T-158), no por limitación técnica del seeder.

**Excepción de porcentaje duplicado documentada:** en Canarias, el tipo cero de IGIC (0%,
`STANDARD_VAT`) y el IGIC exento (0%, `EXEMPT_VAT`) comparten país, territorio, sentido y porcentaje
para las mismas posiciones fiscales — es el ÚNICO caso aceptado; cualquier otra coincidencia de
(país, territorio, sentido, porcentaje) para una misma posición fiscal es un defecto del seed, no un
caso válido. `PASS_THROUGH` queda fuera de esa comprobación por construcción: la propia descripción
de `category` en `tax.aurora.yaml` dice que el suplido queda "fuera de la base imponible", así que no
compite por porcentaje con un tipo real.

**Resolución de país/territorio:** el seeder resuelve `countryId` por `iso3166Alpha2` (ES, PT, IT) y
`administrativeAreaLevel1Id` por `code` ISO 3166-2 (ES-CN, PT-MA, PT-AC) a través de un puerto
cross-BC nuevo, `IFiscalGeographyReader`
(`backend/src/@bridges/fiscal/geography/ports/fiscal-geography-reader.port.ts`, adaptador
`CommonGeographyReaderAdapter` en `@bridges/common/geography/adapters/`, variante zero-leak), según
el patrón de la skill `catalyst-cross-bounded-context-ports`.

**Geografía resuelta por `common`:** `CommonGeographySeeder`
(`backend/src/@app/common/shared/services/common-geography.seeder.ts`) siembra `common/country` y
`common/administrative-area-level-1` desde `common.seed.ts` solo cuando su tabla está vacía:
comprueba `common_country` y `common_administrative_area_level_1` por separado, cada una con su
propia transacción, y una tabla con datos no se toca. Corre antes que este seeder
porque `CommonModule` está más profundo en el árbol de módulos — lo importa el `BridgesModule`
global.

## Por qué es un BC propio

El catálogo fiscal tiene lenguaje, dueño y ritmo de cambio propios: cambia con la normativa y con la
configuración de impuestos de SAP, no con el flujo de las facturas. Por eso vive fuera de
`business-partner-portal`, que solo lo referencia.
