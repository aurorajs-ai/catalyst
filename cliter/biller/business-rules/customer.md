---
bounded_contexts:
  - biller
aggregates:
  - biller/customer
last_updated: 2026-09-04
keywords:
  - simulación de fallo de facturación
  - billing failure simulation
  - isBillingFailureSimulated
  - utilidad de demo
  - demo-only utility
  - etiquetado visible como demo
paths:
  - cliter/biller/customer.aurora.yaml
  - backend/src/@app/biller/customer/domain/biller-customer.field-schema.ts
  - backend/src/@app/biller/customer/infrastructure/drizzle/biller-drizzle-customer.schema.ts
  - frontend/src/app/domains/admin/apps/biller/customer/features/customer-form.component.ts
  - frontend/src/app/domains/admin/apps/biller/customer/customer.columns.ts
  - frontend/public/i18n/biller/es.json
  - frontend/public/i18n/biller/en.json
---

# Reglas de Customer (biller)

> **Glosario**:
>
> - **`isBillingFailureSimulated`**: interruptor booleano sin ningún equivalente en producción.
>   No modela un estado real de facturación; existe únicamente para que el panel de demostración
>   pueda forzar y mostrar cómo se gestiona un fallo de facturación.
> - **Utilidad de demo**: campo que no participa en ninguna decisión de negocio de este change
>   (el motor de facturación que lo consumirá no existe todavía) y que debe quedar visualmente
>   distinguible de un dato real del cliente.

---

## BR-BILLER-005 — `isBillingFailureSimulated` es una utilidad de demostración sin equivalente en producción, y el panel debe etiquetarla visiblemente como tal, nunca como un estado real de facturación

| Campo     | Valor                                                                    |
| --------- | ------------------------------------------------------------------------- |
| Estado    | `active`                                                                   |
| Severidad | `informational`                                                           |
| Origen    | `openspec/changes/archive/2026-09-04-add-biller-master-data/proposal.md`  |

### Enunciado

`isBillingFailureSimulated` es un booleano de demostración, sin equivalente en producción: cuando
está activo, el futuro motor de facturación hará fallar deliberadamente la ejecución de ese
cliente para poder mostrar el manejo de errores. Por defecto está desactivado en todo cliente
nuevo, y el panel debe presentarlo siempre etiquetado como control de demo, nunca como un estado
real de facturación.

### Casos exhaustivos

| # | Escenario                                                          | Resultado                                                                                                                             |
| - | --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| 1 | Alta de un customer nuevo sin especificar el campo                    | `isBillingFailureSimulated = false` (default a nivel de columna y de modelo del formulario)                                            |
| 2 | Operador activa el switch desde el panel (`true`)                     | Persistido y leído tal cual; ninguna lógica de este change reacciona al valor — el motor de facturación que lo consumirá es una pieza futura fuera de alcance (`cliter/biller/CONTEXT.md`, "Fuera de alcance") |
| 3 | Panel en español                                                       | El switch se etiqueta "Simular fallo de facturación (demo)" — visiblemente marcado como control de demo, tanto en el formulario como en la columna del listado |
| 4 | Panel en inglés                                                        | Renderiza la clave cruda sin traducir (`IsBillingFailureSimulated`), sin sufijo "(demo)" — el etiquetado visible como control de demo **no se cumple hoy en inglés** |
| 5 | Columna del listado (`customer.columns.ts`)                           | Usa la misma clave de traducción que el formulario, con el mismo resultado por idioma que los casos 3 y 4                              |

> **Nota (gap de traducción, no de esta regla)**: el caso 4 es un hueco de traducción en
> `frontend/public/i18n/biller/en.json`, no una contradicción del código con la regla — el
> requisito "labelled as a demo control" está satisfecho en español y pendiente de traducir en
> inglés. Se documenta aquí porque el hallazgo es directamente relevante para el enunciado; no se
> corrige en esta tarea (fuera del alcance de rellenar reglas de negocio).

### Implementa

- `cliter/biller/customer.aurora.yaml:99-103` — declaración de `isBillingFailureSimulated`
  (`type: boolean`, `defaultValue: false`) con la descripción "Demonstration-only utility with no
  production equivalent ... Defaults to off on every new customer and must be labelled in the
  panel as a demo control, never presented as a real billing state".
- `backend/src/@app/biller/customer/domain/biller-customer.field-schema.ts:107-111` — field
  schema generado: handler `boolean` simple, sin transformación.
- `backend/src/@app/biller/customer/infrastructure/drizzle/biller-drizzle-customer.schema.ts:35` —
  columna Drizzle con `.default(false)` (caso 1).
- `frontend/src/app/domains/admin/apps/biller/customer/features/customer-form.component.ts:307-310`
  (control `hlm-switch` con la clave de traducción `biller.customer.IsBillingFailureSimulated`) y
  `:343,362` (el modelo del formulario inicializa `isBillingFailureSimulated: init?.isBillingFailureSimulated ?? false`, reforzando el default también en el cliente).
- `frontend/src/app/domains/admin/apps/biller/customer/customer.columns.ts:189-194` — la columna
  del listado usa la misma clave de traducción.
- `frontend/public/i18n/biller/es.json:18` — `"IsBillingFailureSimulated": "Simular fallo de
  facturación (demo)"` (caso 3).
- `frontend/public/i18n/biller/en.json:18` — `"IsBillingFailureSimulated": "IsBillingFailureSimulated"`
  (caso 4: la clave sin traducir).

### Tests

No hay tests ejecutables hoy para `biller/customer`. El contrato está declarado en
`openspec/specs/biller-master-data/spec.md` únicamente por la descripción del campo en el YAML
del agregado (no hay un requisito dedicado en `spec.md` para este campo) — el artefacto que lo
declara formalmente es `cliter/biller/customer.aurora.yaml:99-103`.

### Reglas relacionadas

Ninguna: es una utilidad de demo aislada, sin relación de cascada con el resto de agregados del
bounded context.
