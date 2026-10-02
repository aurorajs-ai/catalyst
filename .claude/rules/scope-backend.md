---
paths:
  - "backend/src/**"
  - "backend/test/**"
---

# Ámbito backend (NestJS 12 + Drizzle + DDD por capas)

Antes de escribir código, lee **`backend/CLAUDE.md`** — lleva la tabla
`Skills (Auto-invoke based on context)` que enruta cada tarea a su skill.

Las **12 skills de este ámbito** viven en `backend/.claude/skills/`. Se disparan por **tarea**:

- **"dónde va este fichero"**, capas `@api`/`@app`/`@aurora`/`@bridges` → `catalyst-project-structure`
- **lógica de negocio** dentro de un handler, o un handler compuesto de flujo de protocolo →
  `catalyst-handler-composer`
- `@ApplySchema`/`@Format`/`@Sanitize`, `QueryStatement` dentro de un handler, semántica de tipos →
  `catalyst-field-schema`
- **guard, interceptor, pipe, filter, decorador**; `@Auth`; `dPermissions.all` →
  `catalyst-nestjs-primitives`
- un BC necesita **leer o escribir en otro BC** → `catalyst-cross-bounded-context-ports`
- elegir el **provider concreto** de un puerto propio del BC (storage, mailer, queue) por proyecto →
  `catalyst-provider-composition`
- **subir, guardar, servir o firmar un fichero** desde otro BC (puertos de `storage-account`,
  `visibility` pública o privada, columna JSON `file`) → `catalyst-storage-account`
- **config en runtime / feature flags / secretos**, procedures de Postgres, migraciones declarativas
  → `catalyst-tools`
- **ciclo de vida / máquina de estados, o reglas configurables (condiciones, acciones)** en una
  entidad → `catalyst-automation`
- **cambio de schema o migración** drizzle-kit → `catalyst-schema-migrations`
- **escribir tests** → `catalyst-backend-testing`
- **revisión de coherencia** de un módulo cerrado → `catalyst-review-module`

Dos cosas que se olvidan a menudo:

- Los ficheros con cabecera `@aurora-catalyst-generated` **son editables**. La reconciliación
  `.origin` se encarga de la regeneración. **Nunca** crees un módulo paralelo para no tocar el
  generado.
- Los e2e de un BC van en `backend/test/acceptance/<bc>/`, no sueltos en `test/`.

> Esta rule existe porque `backend/CLAUDE.md` es un `CLAUDE.md` anidado: se carga al leer un fichero
> de `backend/`, pero **no se re-inyecta tras un `/compact`**. La rule sí se re-evalúa en cada
> lectura posterior. Por eso enruta en vez de duplicar la tabla canónica del `CLAUDE.md`.
