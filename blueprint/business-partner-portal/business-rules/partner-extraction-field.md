---
bounded_contexts:
  - business-partner-portal
aggregates:
  - business-partner-portal/partner-extraction-field
  - business-partner-portal/legal-entity-extraction-field
  - business-partner-portal/extraction-template-field
last_updated: 2026-10-24
keywords:
  - extraction profile
  - perfil de extraccion
  - effective profile
  - perfil efectivo
  - extraction template
  - plantilla de extraccion
  - admitted values
  - valores admitidos
  - prefill
  - precarga
paths:
  - backend/src/@app/business-partner-portal/partner-extraction-field/**
  - backend/src/@app/business-partner-portal/legal-entity-extraction-field/**
  - backend/src/@app/business-partner-portal/extraction-template-field/**
  - backend/src/@app/business-partner-portal/shared/services/business-partner-portal-extraction-profile.*
  - frontend/src/app/domains/admin/apps/business-partner-portal/partner-extraction-field/**
  - frontend/src/app/domains/admin/apps/business-partner-portal/legal-entity-extraction-field/**
  - frontend/src/app/domains/admin/apps/business-partner-portal/extraction-template-field/**
  - blueprint/business-partner-portal/partner-extraction-field.module.yaml
  - blueprint/business-partner-portal/legal-entity-extraction-field.module.yaml
  - blueprint/business-partner-portal/extraction-template-field.module.yaml
---

# Reglas de Partner Extraction Field

> **Glosario**:
>
> - **Nivel**: plantilla global, plantilla de una sociedad o perfil de un proveedor. Cada fila de un
>   nivel configura un campo del diccionario de extraccion.
> - **Perfil efectivo**: la configuracion que se aplica a una factura, calculada al leer a partir de
>   los tres niveles.

---

## BR-BPP-PARTNER-EXTRACTION-FIELD-001 — El perfil efectivo de una factura se calcula al leer: por cada campo manda entera la fila más concreta (proveedor, sociedad de la factura, global), sin sumar contextos, y el contexto del diccionario se devuelve aparte

| Campo      | Valor                                                                  |
| ---------- | ---------------------------------------------------------------------- |
| Estado     | `active`                                                               |
| Severidad  | `blocking`                                                             |
| Origen     | `openspec/changes/archive/2026-10-18-add-extraction-profiles/proposal.md`                |

### Enunciado

El perfil efectivo de una factura se calcula al leer, sin copiar filas: para cada campo del diccionario manda entera la fila mas concreta de las que aplican (proveedor de la factura, si no sociedad de la factura, si no plantilla global), de modo que `isRequired`, el contexto del perfil y `admittedValues` salen de esa unica fila y los contextos nunca se suman entre niveles. El contexto del diccionario se devuelve aparte, porque describe que es el campo y no donde se configura.

### Casos exhaustivos

| #   | Situacion                                                                                              | Resultado |
| --- | ------------------------------------------------------------------------------------------------------ | --------- |
| 1   | Un campo tiene fila de proveedor, de sociedad y global                                                | Gana la del proveedor entera: `isRequired`, contexto y valores admitidos salen de ella |
| 2   | Un campo tiene fila de sociedad y global, y el proveedor no tiene fila                               | Gana la de la sociedad |
| 3   | Un campo solo tiene fila global                                                                       | Se usa la global |
| 4   | La fila ganadora tiene el contexto vacio y una menos concreta lo tiene escrito                       | El contexto del perfil queda vacio: no se hereda ni se suma |
| 5   | La fila ganadora no tiene valores admitidos y una menos concreta si                                  | `admittedValues` queda `[]`: no se hereda |
| 6   | La fila ganadora tiene `admittedValues` a `NULL`                                                      | Se devuelve `[]`, un unico caso vacio para quien consume |
| 7   | El campo del diccionario tiene contexto propio                                                        | Se devuelve en `dictionaryContext`, separado de `profileContext` y sin concatenar |
| 8   | El proveedor tiene fila para `F1` y la plantilla global para `F1` y `F2`                              | `F1` sale del proveedor y `F2` de la global: cada campo se resuelve por separado |
| 9   | La factura no tiene proveedor (`businessPartnerId` `NULL`)                                            | No se lee el nivel proveedor; se combinan global y sociedad |
| 10  | La factura no tiene sociedad (`legalEntityId` `NULL`)                                                 | No se lee el nivel sociedad; se combinan global y proveedor |
| 11  | La factura no tiene proveedor ni sociedad                                                             | Solo se devuelven las filas globales |
| 12  | Otra sociedad u otro proveedor tienen fila para el campo                                              | No aparece: solo se leen las filas del dueno de la factura |
| 13  | Ningun nivel aplicable tiene filas                                                                    | Perfil vacio (lista vacia) |
| 14  | La factura no existe                                                                                  | El error de no encontrada del handler sale sin leer nada mas |
| 15  | Cambia una fila global o de sociedad                                                                  | La siguiente lectura la refleja en toda factura cuyo nivel mas concreto no tiene fila para ese campo; una factura con fila propia no cambia |
| 16  | Una fila de configuracion llega sin su campo del diccionario                                         | Error visible (fila huerfana), no se oculta |
| 17  | La lectura recibe un `handlerMeta` (transaccion)                                                      | Todas las lecturas lo reciben, para compartir conexion |
| 18  | Cualquier lectura                                                                                     | No escribe nada en ningun nivel |

### Implementa

- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-extraction-profile.merge.ts:61` — `mergeExtractionProfile`: funcion pura que resuelve el perfil a partir de los tres niveles.
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-extraction-profile.merge.ts:67` — recorre los niveles de menos a mas concreto y cada fila sustituye a la anterior del mismo campo: gana la fila entera, nunca una mezcla.
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-extraction-profile.merge.ts:87` — `dictionaryContext` y `profileContext` salen de origenes distintos y no se concatenan; un contexto ausente es `null`.
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-extraction-profile.merge.ts:90` — `admittedValues` a `NULL` se normaliza a `[]`.
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-extraction-profile.service.ts:36` — una fila sin su campo del diccionario lanza error en lugar de ocultarse.
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-extraction-profile.service.ts:71` — lee proveedor y sociedad de la factura; una factura inexistente propaga el error del handler.
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-extraction-profile.service.ts:74` — lee la plantilla global con el campo del diccionario cargado en la misma lectura.
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-extraction-profile.service.ts:80` — lee las filas de la sociedad de la factura, y solo si `legalEntityId` no es `NULL`.
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-extraction-profile.service.ts:91` — lee las filas del proveedor de la factura, y solo si `businessPartnerId` no es `NULL`.
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-extraction-profile.service.ts:102` — combina los tres niveles con la funcion pura; el servicio solo usa handlers de lectura (`get`, `find`), ninguno de escritura.

### Tests

- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-extraction-profile.merge.spec.ts:'lets the supplier row win whole over the legal-entity and global rows'` (caso 1).
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-extraction-profile.merge.spec.ts:'lets the legal-entity row win over the global row'` (caso 2).
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-extraction-profile.merge.spec.ts:'takes a lone global row as it is'` (caso 3).
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-extraction-profile.merge.spec.ts:'does not fall back to a less concrete level when the winning row has an empty context'` (caso 4).
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-extraction-profile.merge.spec.ts:'does not fall back to a less concrete level when the winning row has empty admitted values'` (casos 5, 6).
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-extraction-profile.merge.spec.ts:'returns the dictionary context and the profile context apart, never concatenated'` (caso 7).
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-extraction-profile.merge.spec.ts:'merges each field independently'` (caso 8).
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-extraction-profile.merge.spec.ts:'returns no entry when no level has a row'` (caso 13).
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-extraction-profile.service.spec.ts:'merges the three levels of the invoice, the supplier row winning whole'` (caso 1).
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-extraction-profile.service.spec.ts:'does not read the supplier level when the invoice has no supplier'` (caso 9).
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-extraction-profile.service.spec.ts:'does not read the legal-entity level when the invoice has no legal entity'` (caso 10).
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-extraction-profile.service.spec.ts:'returns only the global rows for an invoice with neither supplier nor legal entity'` (caso 11).
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-extraction-profile.service.spec.ts:"ignores another legal entity's rows and another supplier's rows"` (caso 12).
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-extraction-profile.service.spec.ts:'returns an empty profile when no level has a row'` (caso 13).
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-extraction-profile.service.spec.ts:'propagates the not-found error of an unknown invoice and reads nothing else'` (caso 14).
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-extraction-profile.service.spec.ts:'shows a changed global row to two suppliers without own rows, not to a supplier with its own row'` (caso 15).
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-extraction-profile.service.spec.ts:'shows a changed legal-entity row to its invoices'` (caso 15).
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-extraction-profile.service.spec.ts:'fails visibly when a configuration row comes back without its dictionary field'` (caso 16).
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-extraction-profile.service.spec.ts:'passes the handlerMeta to every read'` (caso 17).
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-extraction-profile.service.spec.ts:'filters each owned level by the owner of the invoice and eager-loads the dictionary field everywhere'` (casos 9, 10, 12).

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-059** — el paso «resolver» deja `businessPartnerId` y `legalEntityId` a `NULL` cuando no puede asignarlos; este perfil trata cada `NULL` como un nivel ausente y no cambia como se asignan.
- **BR-BPP-PARTNER-EXTRACTION-FIELD-002** — garantiza una sola fila por campo y nivel, que es lo que hace determinista al ganador de esta regla.
- **BR-BPP-EXTRACTION-FIELD-001** — define los campos del diccionario que los tres niveles configuran.

---

## BR-BPP-PARTNER-EXTRACTION-FIELD-002 — Cada nivel tiene como mucho una fila por campo del diccionario, y una fila nueva se precarga con el valor efectivo del nivel superior sin quedar enlazada a él

| Campo      | Valor                                                                  |
| ---------- | ---------------------------------------------------------------------- |
| Estado     | `active`                                                               |
| Severidad  | `blocking`                                                             |
| Origen     | `openspec/changes/archive/2026-10-18-add-extraction-profiles/proposal.md`                |

### Enunciado

Cada nivel (plantilla global, plantilla de una sociedad, perfil de un proveedor) tiene como mucho una fila por campo del diccionario, y la fila no cambia despues de crearse ni de campo ni de dueno. Al anadir una fila nueva en el panel, el formulario se precarga solo como guia con los valores efectivos del nivel superior (proveedor: la fila de una de sus sociedades y, si no hay, la global; sociedad: la global), y la fila guardada no guarda ningun enlace con la que sirvio de origen.

### Casos exhaustivos

| #   | Situacion                                                                                          | Resultado |
| --- | -------------------------------------------------------------------------------------------------- | --------- |
| 1   | Segunda fila global para el mismo campo del diccionario                                           | Rechazada por el indice unico `bpp_extraction_template_field_extraction_field_id` |
| 2   | Segunda fila del mismo proveedor o de la misma sociedad para el mismo campo                       | Rechazada por el indice unico `(dueno, campo)` de su nivel |
| 3   | Dos duenos distintos con fila para el mismo campo                                                 | Ambas se guardan |
| 4   | Una peticion de actualizacion trae otro campo o otro dueno para una fila existente                | El campo y el dueno de la fila no cambian (`createOnly`) |
| 5   | Se anade una fila de sociedad y se elige el campo; la plantilla global tiene fila para el campo  | El formulario muestra `isRequired`, contexto y valores admitidos de la fila global |
| 6   | Se anade una fila de proveedor; alguna sociedad del proveedor tiene fila para el campo            | El formulario muestra los valores de esa fila; si hay varias, la primera devuelta (es solo una guia) |
| 7   | Se anade una fila de proveedor; ninguna sociedad del proveedor tiene fila y la global si           | El formulario muestra los valores de la fila global |
| 8   | Se anade una fila de proveedor y el proveedor no tiene ninguna sociedad                           | Va directo a la fila global, sin consultar filas de sociedad |
| 9   | No hay fila en ningun nivel superior para el campo elegido                                        | El formulario conserva los valores por defecto: no obligatorio, contexto vacio, sin valores admitidos |
| 10  | Se cambia el campo elegido y el nuevo no tiene fila superior                                      | El formulario vuelve a los valores por defecto, sin arrastrar los del campo anterior |
| 11  | Se guarda una fila precargada                                                                     | Se guarda bajo su dueno con los valores del formulario, sin ninguna referencia a la fila de origen |
| 12  | Cambia despues la fila superior de la que se precargo                                             | La fila guardada conserva sus valores y sigue ganando en el perfil efectivo |
| 13  | Se abre una fila existente para editarla                                                          | No se consulta ningun nivel superior y el formulario muestra los valores guardados |

### Implementa

- `blueprint/business-partner-portal/extraction-template-field.module.yaml:33` — `extractionFieldId` con `createOnly` e indice unico `bpp_extraction_template_field_extraction_field_id`: una fila global por campo.
- `blueprint/business-partner-portal/legal-entity-extraction-field.module.yaml:34` — `legalEntityId` con `createOnly` e indice unico compuesto `(legalEntityId, extractionFieldId)`.
- `blueprint/business-partner-portal/legal-entity-extraction-field.module.yaml:52` — `extractionFieldId` con `createOnly`.
- `blueprint/business-partner-portal/partner-extraction-field.module.yaml:34` — `businessPartnerId` con `createOnly` e indice unico compuesto `(businessPartnerId, extractionFieldId)`.
- `blueprint/business-partner-portal/partner-extraction-field.module.yaml:52` — `extractionFieldId` con `createOnly`.
- `backend/src/database/migrations/drizzle/20261017221654_add-extraction-profiles/migration.sql:40` — crea los tres indices unicos (global en la linea 40, sociedad en la 42, proveedor en la 44).
- `frontend/src/app/domains/admin/apps/business-partner-portal/legal-entity-extraction-field/features/legal-entity-extraction-field-form-embed.component.ts:275` — `prefillFromGlobalRow`: al elegir el campo, en modo `new`, rellena el formulario con la fila global (o con los valores por defecto si no hay).
- `frontend/src/app/domains/admin/apps/business-partner-portal/legal-entity-extraction-field/features/legal-entity-extraction-field-form-embed.component.ts:277` — solo en modo `new` y con campo elegido; en edicion no consulta nada.
- `frontend/src/app/domains/admin/apps/business-partner-portal/legal-entity-extraction-field/features/legal-entity-extraction-field-form-embed.component.ts:297` — `submit`: el dueno se anade al guardar y no hay ninguna referencia a la fila global.
- `frontend/src/app/domains/admin/apps/business-partner-portal/partner-extraction-field/features/partner-extraction-field-form-embed.component.ts:279` — `prefillFromAbove`: al elegir el campo, en modo `new`, cadena sociedades del proveedor, luego global.
- `frontend/src/app/domains/admin/apps/business-partner-portal/partner-extraction-field/features/partner-extraction-field-form-embed.component.ts:281` — solo en modo `new` y con campo elegido; en edicion no consulta nada.
- `frontend/src/app/domains/admin/apps/business-partner-portal/partner-extraction-field/features/partner-extraction-field-form-embed.component.ts:296` — sin sociedades del proveedor pasa directo al nivel global.
- `frontend/src/app/domains/admin/apps/business-partner-portal/partner-extraction-field/features/partner-extraction-field-form-embed.component.ts:299` — busca la fila del campo en las sociedades del proveedor, con `limit: 1` (la primera devuelta).
- `frontend/src/app/domains/admin/apps/business-partner-portal/partner-extraction-field/features/partner-extraction-field-form-embed.component.ts:311` — sin fila de sociedad recurre a la fila global.
- `frontend/src/app/domains/admin/apps/business-partner-portal/partner-extraction-field/features/partner-extraction-field-form-embed.component.ts:321` — vuelca `isRequired`, contexto y valores admitidos de la fila superior, o los valores por defecto si no hay.
- `frontend/src/app/domains/admin/apps/business-partner-portal/partner-extraction-field/features/partner-extraction-field-form-embed.component.ts:333` — `submit`: guarda bajo el proveedor con los valores del formulario, sin referencia a la fila de origen.

### Tests

- `frontend/src/app/domains/admin/apps/business-partner-portal/legal-entity-extraction-field/features/legal-entity-extraction-field-form-embed.component.spec.ts:'takes the global row of the picked field'` (caso 5).
- `frontend/src/app/domains/admin/apps/business-partner-portal/legal-entity-extraction-field/features/legal-entity-extraction-field-form-embed.component.spec.ts:'resets to the defaults when the next picked field has no row above'` (caso 10).
- `frontend/src/app/domains/admin/apps/business-partner-portal/legal-entity-extraction-field/features/legal-entity-extraction-field-form-embed.component.spec.ts:'keeps the defaults when no row exists above'` (caso 9).
- `frontend/src/app/domains/admin/apps/business-partner-portal/legal-entity-extraction-field/features/legal-entity-extraction-field-form-embed.component.spec.ts:'saves the prefilled values under the legal entity, with no link to the global row'` (caso 11).
- `frontend/src/app/domains/admin/apps/business-partner-portal/legal-entity-extraction-field/features/legal-entity-extraction-field-form-embed.component.spec.ts:'never queries in edit mode and keeps the stored values'` (caso 13).
- `frontend/src/app/domains/admin/apps/business-partner-portal/partner-extraction-field/features/partner-extraction-field-form-embed.component.spec.ts:'takes the row of the supplier legal entities, ahead of the global row'` (caso 6).
- `frontend/src/app/domains/admin/apps/business-partner-portal/partner-extraction-field/features/partner-extraction-field-form-embed.component.spec.ts:'falls back to the global row when no legal entity has a row for the field'` (caso 7).
- `frontend/src/app/domains/admin/apps/business-partner-portal/partner-extraction-field/features/partner-extraction-field-form-embed.component.spec.ts:'goes straight to the global row when the supplier has no legal entity'` (caso 8).
- `frontend/src/app/domains/admin/apps/business-partner-portal/partner-extraction-field/features/partner-extraction-field-form-embed.component.spec.ts:'resets to the defaults when the next picked field has no row above'` (caso 10).
- `frontend/src/app/domains/admin/apps/business-partner-portal/partner-extraction-field/features/partner-extraction-field-form-embed.component.spec.ts:'keeps the defaults when no row exists above'` (caso 9).
- `frontend/src/app/domains/admin/apps/business-partner-portal/partner-extraction-field/features/partner-extraction-field-form-embed.component.spec.ts:'saves the prefilled values under the supplier, with no link to the row above'` (caso 11).
- `frontend/src/app/domains/admin/apps/business-partner-portal/partner-extraction-field/features/partner-extraction-field-form-embed.component.spec.ts:'never queries in edit mode and keeps the stored values'` (caso 13).

### Reglas relacionadas

- **BR-BPP-PARTNER-EXTRACTION-FIELD-001** — el ganador del perfil efectivo es determinista porque cada nivel tiene una sola fila por campo; ademas, como la fila precargada no queda enlazada, un cambio posterior en el nivel superior no la altera (caso 12).
- **BR-BPP-EXTRACTION-FIELD-004** — las filas apuntan al campo del diccionario sin restriccion en la base de datos; esa regla las borra con el campo.

---

## Cascadas que afectan a este agregado

- ← **BR-BPP-EXTRACTION-FIELD-004** (vive en [`extraction-field.md`](./extraction-field.md); este agregado y sus dos hermanos de nivel son el efecto: sus filas se borran con el campo del diccionario al que apuntan).
