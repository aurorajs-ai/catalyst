---
bounded_contexts:
  - biller
aggregates:
  - biller/device
last_updated: 2026-09-04
keywords:
  - aniversario de la cuota anual
  - annual fee anniversary
  - deliveredAt
  - fecha de entrega
  - independiente de createdAt
  - independent of createdAt and registeredAt
paths:
  - cliter/biller/device.aurora.yaml
  - backend/src/@app/biller/device/domain/biller-device.field-schema.ts
  - backend/src/@app/biller/device/application/create/**
  - backend/src/@app/biller/device/application/update/**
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
- `frontend/src/app/domains/admin/apps/biller/device/features/device-form.component.ts:326` — el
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

- **BR-BILLER-002** — vive en `promotion.md`. El agregado `promotion` que esa regla describía fue
  eliminado por el change `simplify-biller-tariff-model` (colapsado en `tariff`); la regla sigue
  en ese archivo, pendiente de derogación formal en la tarea 10.1 del change (post-archive). El
  invariante sucesor —la ventana de vigencia `[validFrom, validTo]`— vive ahora en `tariff`, y es
  ese invariante, junto con el aniversario del dispositivo que describe esta regla, el que el
  futuro motor de facturación consumirá para decidir cargos.
- **BR-BILLER-004** — vive en `tariff.md`. El importe que se cobrará en el aniversario lo fija la
  tarifa asignada (`device.tariffId`), no este agregado.
