---
bounded_contexts:
  - tools
aggregates:
  - tools/custom-field-definition
  - tools/custom-field-group
  - tools/custom-field-option
last_updated: 2026-07-13
keywords:
  - campos personalizados
  - custom fields
  - custom_field_definition
  - custom_field_group
  - key inmutable
  - immutable key
  - redondeo de escala
  - scale rounding
  - permisos heredados
  - inherited permissions
  - ACL por campo
  - field-level ACL
paths:
  - cliter/tools/custom-field-definition.aurora.yaml
  - cliter/tools/custom-field-group.aurora.yaml
  - cliter/tools/custom-field-option.aurora.yaml
  - backend/src/@app/tools/custom-field-definition/**
  - backend/src/@app/tools/custom-field-group/**
  - backend/src/@app/tools/custom-field-option/**
---

# Reglas de Custom Field

> **Glosario**:
>
> - **`custom_field_group`**: sección visual y unidad de reutilización de campos personalizados; se asocia a N entidades vía el M2M `custom_field_group_entity`.
> - **`custom_field_definition`**: definición de un campo personalizado (`type`, `scale`, `required`, `searchable`); pertenece a exactamente un `custom_field_group`.
> - **`custom_field_option`**: catálogo de opciones propio de una definición `select`/`multiselect`.
> - **campo generado de valores**: la tabla `<entidad>_custom_field_value` que genera el agregado consumidor al activar el flag opt-in (fuera del BC `tools`).

---

## BR-TOOLS-CUSTOM-FIELD-001 — Una definición de campo personalizado pertenece a un grupo y su key es inmutable

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `proposed`                                                             |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-07-13-add-custom-fields/proposal.md`    |

<!-- [VERIFICAR] Confirmar Severidad (`blocking` vs `informational`) con producto/dominio. -->

### Enunciado

<!-- [VERIFICAR] Redacta una o dos frases en español describiendo la regla. -->

### Casos exhaustivos

<!-- [VERIFICAR] Define las columnas y enumera los casos relevantes. -->

| #   | <columna 1> | Resultado |
| --- | ----------- | --------- |
| 1   | ...         | ...       |

### Implementa

<!-- [VERIFICAR] Cita paths reales del código que implementan esta regla. -->

- `backend/src/@app/tools/custom-field-definition/.../<file>.ts:<line>` — <qué hace en el flujo>

### Tests

<!-- [VERIFICAR] Cita los tests linkeables. -->

---

## BR-TOOLS-CUSTOM-FIELD-002 — El valor se persiste en la columna tipada correspondiente al type, redondeado a la escala

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `proposed`                                                             |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-07-13-add-custom-fields/proposal.md`    |

<!-- [VERIFICAR] Confirmar Severidad (`blocking` vs `informational`) con producto/dominio. -->

### Enunciado

<!-- [VERIFICAR] Redacta una o dos frases en español describiendo la regla. -->

### Casos exhaustivos

<!-- [VERIFICAR] Define las columnas y enumera los casos relevantes. -->

| #   | <columna 1> | Resultado |
| --- | ----------- | --------- |
| 1   | ...         | ...       |

### Implementa

<!-- [VERIFICAR] Cita paths reales del código que implementan esta regla. -->

- `backend/src/@app/tools/custom-field-definition/.../<file>.ts:<line>` — <qué hace en el flujo>

### Tests

<!-- [VERIFICAR] Cita los tests linkeables. -->

---

## BR-TOOLS-CUSTOM-FIELD-003 — Los valores de campo personalizado heredan los permisos de la entidad padre, sin ACL por campo

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `proposed`                                                             |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-07-13-add-custom-fields/proposal.md`    |

<!-- [VERIFICAR] Confirmar Severidad (`blocking` vs `informational`) con producto/dominio. -->

### Enunciado

<!-- [VERIFICAR] Redacta una o dos frases en español describiendo la regla. -->

### Casos exhaustivos

<!-- [VERIFICAR] Define las columnas y enumera los casos relevantes. -->

| #   | <columna 1> | Resultado |
| --- | ----------- | --------- |
| 1   | ...         | ...       |

### Implementa

<!-- [VERIFICAR] Cita paths reales del código que implementan esta regla. -->

- `backend/src/@app/tools/custom-field-definition/.../<file>.ts:<line>` — <qué hace en el flujo>

### Tests

<!-- [VERIFICAR] Cita los tests linkeables. -->
