---
scope: project
bounded_contexts: []
last_updated: 2026-05-28
keywords:
  - archivo generado editable
  - generated file editable
  - aurora-catalyst-generated
  - origin reconciliation
  - reconciliación origin
  - three-way merge
  - content-hash
  - catalyst generate force
  - aurora infraestructura compartida
paths:
  - backend/src/@app/**
  - backend/src/@api/**
  - frontend/src/app/**
---

# Código generado y reconciliación `.origin`

> **Glosario**:
>
> - **`@aurora-catalyst-generated`**: cabecera que marca un archivo como salida de `catalyst generate`.
>   Es metadata de origen, NO una prohibición de edición.
> - **`.origin`**: snapshot de la última salida del template para ese archivo.
> - **Three-way merge**: comparación en regen entre archivo editado actual, snapshot `.origin` y
>   nueva salida del template.
> - **`@aurora/`**: infraestructura compartida hand-written que el proyecto posee; tampoco es
>   "no tocar".

---

## HR-CODEGEN-001 — Generated files son editables; .origin reconcilia

| Campo     | Valor                                                                                              |
| --------- | -------------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                           |
| Severidad | `blocking`                                                                                         |
| Origen    | auto-memory `feedback_generated_editable_and_ports_default.md` (parte 1, originSessionId 93db189a) |

### Enunciado

Los archivos con cabecera `@aurora-catalyst-generated` SON editables a mano. El sistema `.origin` +
content-hash hace un three-way merge en cada regen: el archivo editado actual vs el snapshot
`.origin` (última salida del template) vs la nueva salida del template. Si tus ediciones no
conflictan, **sobreviven**; si conflictan, se deja un `.origin.ts` al lado para reconciliación
manual. La cabecera NO es una prohibición. `@aurora/` tampoco es "no tocar": es infraestructura
compartida hand-written que el proyecto posee y mantiene.

### Casos exhaustivos

| #   | Situación                                                                                   | ¿Permitido? | Acción correcta                                                                                                                |
| --- | ------------------------------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Editar a mano un archivo con cabecera `@aurora-catalyst-generated`                           | SÍ          | Editar en sitio; `.origin` reconcilia en la próxima regen (`--force` deja `.origin.ts` solo si hay conflicto real).            |
| 2   | Crear un módulo/barrel paralelo para no tocar el archivo generado                            | **NO**      | Editar el generado directamente. Ver **HR-MODULES-001** (Shadow Module Antipattern).                                           |
| 3   | Una op hand-tuned diverge de lo que emitiría el template (p. ej. query argless/minimal)      | SÍ          | Ponerla en el archivo generado natural y reconciliar la propuesta del template en la regen `--force`.                          |

### Anchor patterns

Un futuro guard debe vigilar:

- Comentarios o PRs que justifiquen una estructura nueva alegando "el archivo es
  `@aurora-catalyst-generated`, no se puede tocar": razonamiento incorrecto que suele preceder a un
  shadow module (HR-MODULES-001).
- Edits bajo `backend/src/@aurora/**` o `frontend/src/@aurora/**` rechazados con el argumento de que
  `@aurora` es "no tocar": es infraestructura del proyecto, sí se edita.
- Archivos `.origin.ts` sin reconciliar acumulándose en el árbol (señal de conflictos de regen
  pendientes, no de prohibición).

### Reglas relacionadas

- **HR-MODULES-001** — el corolario directo: nunca crear un módulo paralelo para evitar editar el
  generado.
- **HR-PORTS-001** — cuando la edición del generado implica una dep cross-layer `@aurora ↔ app`,
  resolverla con port + adapter.
