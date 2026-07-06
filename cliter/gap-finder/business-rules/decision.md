---
bounded_contexts:
  - gap-finder
aggregates:
  - gap-finder/decision
last_updated: 2026-07-05
keywords:
  - decisión de inversión
  - investment decision
  - comentario obligatorio
  - mandatory comment
  - precio al decidir
  - priceAtDecision
  - decisión anclada al estudio
  - decision anchored to study
  - post-mortem
  - seguimiento sombra
  - shadow tracking
paths:
  - cliter/gap-finder/decision.aurora.yaml
  - backend/src/@app/gap-finder/decision/**
---

# Reglas de GapFinderDecision

> **Glosario**:
>
> - **Decisión**: veredicto humano sobre un estudio (DISCARD/WAIT/ENTER) — dato de primera clase del BC, no un apunte informal.
> - **Seguimiento sombra**: medición de retornos a 6/12/24 meses de TODA decisión (incluidos los descartes) vía decision-review, siempre desde `priceAtDecision`.

---

## BR-GAPFINDER-001 — Toda decisión exige comentario y queda anclada al estudio (study) que la motivó

| Campo     | Valor                                                               |
| --------- | ------------------------------------------------------------------- |
| Estado    | `active`                                                            |
| Severidad | `blocking`                                                          |
| Origen    | `openspec/changes/archive/2026-07-05-add-gap-finder-bc/proposal.md` |

### Enunciado

Una decisión no puede persistirse sin su motivo escrito (`comment`), sin el precio de la acción en el momento de decidir (`priceAtDecision`) ni sin referencia al estudio que la motivó (`studyId`): el post-mortem (FR-20) solo funciona si cada decisión dejó registrado su porqué con las palabras de entonces, y el seguimiento sombra (FR-24) mide todos los retornos desde ese precio.

### Casos exhaustivos

| #   | `comment`        | `priceAtDecision` | `studyId`           | Resultado                                                       |
| --- | ---------------- | ----------------- | ------------------- | --------------------------------------------------------------- |
| 1   | presente         | presente          | presente y válido   | La decisión se persiste                                          |
| 2   | ausente / `null` | presente          | presente            | Rechazada — la validación de nulabilidad generada devuelve 400   |
| 3   | presente         | ausente / `null`  | presente            | Rechazada — la validación de nulabilidad generada devuelve 400   |
| 4   | presente         | presente          | ausente / `null`    | Rechazada — la validación de nulabilidad generada devuelve 400   |
| 5   | presente         | presente          | UUID de study inexistente | Rechazada por integridad referencial en BD (ver Asunciones)      |

### Asunciones a verificar

- **[VERIFICAR caso 5]**: el CRUD generado no pre-valida la existencia del study; el rechazo llegaría como error de integridad referencial de Postgres (FK), no como 400 semántico. Confirmar la superficie exacta del error cuando exista el primer flujo hand-written que cree decisiones.

### Implementa

- `cliter/gap-finder/decision.aurora.yaml:30` (`studyId`, `nullable: false`), `:76` (`comment`, `nullable: false`), `:127` (`priceAtDecision`, `nullable: false`) — la fuente de verdad del esquema; la obligatoriedad se declara aquí y el CLI la propaga.
- `backend/src/@app/gap-finder/decision/infrastructure/drizzle/gap-finder-drizzle-decision.schema.ts:25,32,39` — columnas `study_id`, `comment` y `price_at_decision` con `.notNull()` en la tabla física.
- `backend/src/@app/gap-finder/decision/domain/gap-finder-decision.field-schema.ts` — `FieldSchema` generado con `nullable: false`; `@ApplySchema` en los handlers de create/update rechaza payloads sin estos campos antes de persistir.

Sin código de enforcement runtime propio más allá del CRUD generado: el bloqueo lo dan la validación de nulabilidad de `@ApplySchema` y las columnas NOT NULL. No existe aún lógica hand-written que cree decisiones.

### Tests

No hay tests hand-written de este agregado (el CRUD es 100% generado por el CLI y la Fase 1 no añadió lógica propia). La nulabilidad está cubierta por la cadena generada `@ApplySchema` + NOT NULL; el primer flujo hand-written que cree decisiones (motor de decisión, fase posterior) deberá traer su test citando esta regla.

### Reglas relacionadas

- **BR-GAPFINDER-004** — el estudio al que ancla la decisión es un snapshot inmutable: el ancla no puede cambiar de significado a posteriori.
