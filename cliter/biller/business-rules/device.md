---
bounded_contexts:
  - biller
aggregates:
  - biller/device
last_updated: 2026-09-05
keywords:
  - aniversario de la cuota anual
  - annual fee anniversary
  - deliveredAt
  - fecha de entrega
  - independiente de createdAt
  - independent of createdAt and registeredAt
  - tariffId obligatorio
  - mandatory tariffId
  - sin prorrateo
  - no proration
  - sin foreign key en base de datos
  - no database foreign key
paths:
  - cliter/biller/device.aurora.yaml
  - backend/src/@app/biller/device/domain/biller-device.field-schema.ts
  - backend/src/@app/biller/device/application/create/**
  - backend/src/@app/biller/device/application/update/**
  - backend/src/@app/biller/tariff/application/delete/**
  - backend/src/@api/biller/device/graphql/biller-device.graphql
  - frontend/src/app/domains/admin/apps/biller/device/features/device-form.component.ts
---

# Reglas de Device (biller)

> **Glosario**:
>
> - **Aniversario de la cuota anual**: el mes y día en que un dispositivo en modo `ANNUAL` factura
>   su cuota completa, sin prorrateo. Es un dato de negocio, no un cálculo derivado de ninguna
>   marca temporal de auditoría.
> - **`deliveredAt`**: fecha de entrega física del dispositivo al cliente. Es el único campo que
>   fija el aniversario; se declara en el YAML del agregado y se persiste sin transformación.

---

## BR-BILLER-001 — El aniversario de la cuota anual de un dispositivo es su fecha de entrega (`deliveredAt`), nunca la fecha de creación del registro ni la de alta del cliente

| Campo     | Valor                                                                    |
| --------- | ------------------------------------------------------------------------- |
| Estado    | `active`                                                                   |
| Severidad | `blocking`                                                                 |
| Origen    | `openspec/changes/archive/2026-09-04-add-biller-master-data/proposal.md`  |

### Enunciado

El aniversario de la cuota anual de un `BillerDevice` es su `deliveredAt`: la fecha de entrega
física del dispositivo, capturada una sola vez y ajena a cualquier otra marca temporal. Ni la
fecha de creación del registro (`createdAt`, gestionada automáticamente por el sistema) ni la
fecha de alta del cliente (`customer.registeredAt`) intervienen en su cálculo, y editar cualquier
otro campo del dispositivo (matrícula, tarifa, estado) no lo modifica.

### Casos exhaustivos

| # | Escenario                                                                          | Resultado                                                                                                          |
| - | ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| 1 | Dispositivo entregado a mitad de año (`deliveredAt = 2026-05-15`)                   | El aniversario reportado es mayo, en cualquier lectura y sea cual sea el periodo de facturación en curso            |
| 2 | Dispositivo creado en el sistema mucho después de su entrega real (importación histórica: `createdAt` ≫ `deliveredAt`) | `deliveredAt` conserva la fecha real de entrega; `createdAt` no participa en el cálculo del aniversario             |
| 3 | Cliente con `registeredAt` distinto de la fecha de entrega de su dispositivo        | El aniversario usa `device.deliveredAt`, nunca `customer.registeredAt`                                              |
| 4 | Edición de `licensePlate`, `tariffId` o `status` tras el alta                       | `deliveredAt` no cambia (payload parcial: los campos no incluidos en el update no se tocan)                        |
| 5 | Dispositivo en `feeMode = PAY_PER_USE`                                              | **[VERIFICAR caso 5]**: el campo se sigue exigiendo (`nullable: false`) y se almacena igual, pero el motor de facturación que decidirá si lo usa fuera de `ANNUAL` no existe todavía en este change — su comportamiento real queda pendiente de verificar cuando se implemente |

### Implementa

- `cliter/biller/device.aurora.yaml:87-90` — declaración de `deliveredAt` (`type: date`,
  `nullable: false`) con la descripción que fija la semántica: "this is the annual-fee
  anniversary ... and stays fixed across every later edit to licence plate, tariff or status".
- `backend/src/@app/biller/device/domain/biller-device.field-schema.ts:77-81` — field schema
  generado: handler de tipo `date` sin `format`/`sanitize` que transforme o recalcule el valor.
- `frontend/src/app/domains/admin/apps/biller/device/features/device-form.component.ts:333` — el
  modelo del formulario inicializa `deliveredAt` únicamente desde el registro existente
  (`toWireDate(init?.deliveredAt)`), nunca desde `createdAt` ni desde datos del cliente.

### Tests

No hay tests ejecutables hoy para `biller/device` (módulo generado sin lógica de negocio propia
más allá de la declarativa) — verificado con `find backend/src/@app/biller/device -name
"*.spec.ts"` (sin resultados). El contrato está declarado en
`openspec/specs/biller-master-data/spec.md`, requisito "The annual fee anniversary is the device
delivery date", con los escenarios "The anniversary survives edits to unrelated fields" y "A
device delivered mid-year keeps that month as its anniversary" — el artefacto que lo declara
formalmente es `cliter/biller/device.aurora.yaml:87-90`.

### Reglas relacionadas

- **BR-BILLER-002** — derogada, vive en `promotion.md`. El agregado `promotion` que esa regla
  describía fue eliminado por el change `simplify-biller-tariff-model` (colapsado en `tariff`);
  su sucesora es **BR-BILLER-006**, que vive en `tariff.md` y describe el mismo invariante —la
  ventana de vigencia cerrada— ahora como `tariff.validFrom`/`validTo`. Es ese invariante, junto
  con el aniversario del dispositivo que describe esta regla, el que el futuro motor de
  facturación consumirá para decidir cargos.
- **BR-BILLER-004** — vive en `tariff.md`. El importe que se cobrará en el aniversario lo fija la
  tarifa asignada (`device.tariffId`), no este agregado.

---

## BR-BILLER-007 — Todo dispositivo factura contra exactamente una tarifa, y el cambio de tarifa se alinea siempre al aniversario de cobro del dispositivo, sin prorrateo ni historial de asignación

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-09-05-simplify-biller-tariff-model/proposal.md` |

### Enunciado

Todo `BillerDevice` factura contra exactamente una tarifa: `tariffId` es obligatorio en el YAML
del agregado, en el schema Drizzle, en el input de creación GraphQL y en el formulario del panel —
ninguna capa admite un device sin tarifa. Un cambio de tarifa se alinea siempre con el aniversario
de cobro del dispositivo (`deliveredAt`, BR-BILLER-001), por lo que no hay prorrateo ni historial
de asignaciones anteriores, como explicó Emilio Calvo en la misma reunión de alcance: «justamente
hacemos este cambio en la misma fecha en que le toca cobrar la cuota, con lo cual no hay
prorrateo». Como consecuencia del lado de escritura, ninguna tarifa todavía referenciada por un
device puede eliminarse, ni por id ni en lote.

### Diagrama de cascada

```
DELETE tariff(id)
  │
  ▼
getDevicesService.main({ where: { tariffId: { eq: id } } })
  │
  ├─ devices.length > 0 ──▶ ConflictException (la tarifa NO se borra)
  └─ devices.length === 0 ──▶ deleteByIdService.main(id)  (se borra)

DELETE tariffs(queryStatement, constraint)
  │
  ▼
assertNoBulkDeleteBypassKey sobre AMBOS argumentos
  │  (limit / offset / aggregation presentes en cualquiera de los dos)
  ├─ sí ──▶ BadRequestException (ni siquiera se consulta qué tarifas matchean)
  └─ no ──▶ getService.main(...) → tariffs
              │
              ▼
            getDevicesService.main({ where: { tariffId: { in: tariffs.map(id) } } })
              │
              ├─ devices.length > 0 ──▶ ConflictException (NINGUNA tarifa del lote se borra)
              └─ devices.length === 0 ──▶ deleteService.main(...)  (se borra el lote completo)
```

### Casos exhaustivos

| # | Escenario                                                                                  | Resultado                                                                                                    |
| - | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| 1 | Se crea un device sin especificar `tariffId`                                                  | Rechazado — `tariffId` es `nullable: false` en el YAML, `.notNull()` en Drizzle y `tariffId: ID!` en el input GraphQL de creación; el formulario del panel también lo marca `required` |
| 2 | Se cambia el `tariffId` de un device ya existente                                             | El cambio se aplica en la misma fecha del aniversario de cobro (`deliveredAt`); no se prorratea ningún importe ni se guarda un histórico de asignaciones anteriores |
| 3 | Se intenta eliminar por id (`deleteById`) una tarifa referenciada por al menos un device       | Rechazada con `ConflictException`; la tarifa permanece intacta                                                |
| 4 | Se intenta eliminar en lote (`delete`) un conjunto de tarifas donde al menos una está referenciada | Rechazado el lote completo con `ConflictException`; ninguna tarifa del lote se borra, ni siquiera las no referenciadas |
| 5 | Se elimina (por id o en lote) una tarifa que ningún device referencia                         | Se borra correctamente                                                                                          |
| 6 | El borrado en lote lleva `limit`, `offset` o `aggregation` en `queryStatement` o en `constraint` | Rechazado con `BadRequestException` antes de consultar nada: el repositorio compila solo el `where` en el DELETE, así que esas claves nunca acotarían de verdad el borrado |
| 7 | (invariante estructural, no ligado a un escenario de escritura)                                | No existe foreign key en base de datos para `device.tariffId` (`avoidConstraint: true`); el invariante vive únicamente en la capa de aplicación — en los dos handlers de borrado de tarifa, no en un constraint de PostgreSQL |

### Implementa

- `cliter/biller/device.aurora.yaml:46-57` — declaración de `tariffId` (`nullable: false`,
  relación `many-to-one` con `avoidConstraint: true`, caso 1 y 7).
- `backend/src/@app/biller/device/infrastructure/drizzle/biller-drizzle-device.schema.ts:14` —
  columna `tariffId: uuid('tariff_id').notNull()`, sin `.references(...)` (caso 1 y 7).
- `backend/src/@api/biller/device/graphql/biller-device.graphql:90` — `tariffId: ID!` en
  `BillerCreateDeviceInput` (caso 1).
- `frontend/src/app/domains/admin/apps/biller/device/features/device-form.component.ts:344` —
  `required(path.tariffId)` en el schema de `signalForm` (caso 1).
- `backend/src/@app/biller/tariff/application/delete/biller-delete-tariff-by-id.handler.ts:38-49`
  — el guard: consulta `getDevicesService.main({ where: { tariffId: { eq: id } } })` y lanza
  `ConflictException` si `referencingDevices.length > 0` (caso 3).
- `backend/src/@app/biller/tariff/application/delete/biller-delete-tariffs.handler.ts:16-38` y
  `:40-51` — `BULK_DELETE_UNSUPPORTED_KEYS` y `assertNoBulkDeleteBypassKey`, invocada sobre
  `queryStatement` y `constraint` en `:69-70` antes de tocar cualquier servicio (caso 6); `:74-87`
  — el mismo guard de referencia por lote, con `ConflictException` si `referencingDevices.length >
  0` (caso 4).

### Tests

- `backend/src/@app/biller/tariff/application/delete/biller-delete-tariff-by-id.handler.spec.ts` —
  3 tests: `'throws NotFoundException when the tariff does not exist'`, `'deletes a tariff
  referenced by no device'` (caso 5) y `'refuses to delete a tariff referenced by one or more
  devices, and leaves it intact'` (caso 3).
- `backend/src/@app/biller/tariff/application/delete/biller-delete-tariffs.handler.spec.ts` — 9
  tests, entre ellos: `'deletes tariffs referenced by no device'` (caso 5), `'refuses to delete a
  batch when at least one matched tariff is still referenced by a device'` (caso 4), los seis
  `'rejects a queryStatement/constraint carrying limit/offset/aggregation...'` (caso 6) y
  `'skips the device check when no tariff matches the query'`.

No hay test ejecutable hoy para el caso 1 (rechazo de un device sin `tariffId`) ni para el caso 2
(alineación al aniversario, ausencia de prorrateo e historial): son módulos generados sin lógica de
negocio propia en ese punto — verificado con `find backend/src/@app/biller/device -name
"*.spec.ts"` (sin resultados). El contrato está declarado en `cliter/biller/device.aurora.yaml:46-57`
y en la descripción del módulo (`cliter/biller/device.aurora.yaml:13`, "bills against exactly one
tariff from the tariff master").

### Reglas relacionadas

- **BR-BILLER-001** — vive en este mismo archivo. El aniversario (`deliveredAt`) que fija CUÁNDO
  se cobra es independiente de QUÉ tarifa se cobra, pero esta regla (007) es la que ata el cambio
  de tarifa a esa misma fecha, sin crear un evento de prorrateo intermedio.
- **BR-BILLER-006** — vive en `tariff.md`. Es el agregado `tariff` que esta regla obliga a
  referenciar; la unicidad de `code` y el hecho de que varios devices compartan una tarifa (casos
  6-7 de esa regla) son la razón por la que el borrado aquí debe comprobar referencias antes de
  ejecutarse.

