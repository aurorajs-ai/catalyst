---
paths:
  - "frontend/src/**"
  - "frontend/libs/**"
---

# Ámbito frontend (Angular 22 + Spartan + Tailwind 4)

Antes de escribir código, lee **`frontend/CLAUDE.md`** — lleva las convenciones de Angular del
proyecto y la tabla `Skills (Auto-invoke based on context)` que enruta cada tarea a su skill.

Las **11 skills de este ámbito** viven en `frontend/.claude/skills/`. Se disparan por **tarea**, no
por tipo de fichero, así que la elección es tuya:

- vas a **leer o mutar datos del servidor** (pantalla de listado o detalle, `ResolveFn`, query o
  mutation propia) → `catalyst-data-layer`
- **compones** una pantalla con `@aurora/components` → `catalyst-component-catalog`
- **columnas, celdas o infraestructura** de data-table → `catalyst-data-table-management`
- **componer o auditar** un form / detail → `catalyst-form-composer-auditor`
- **espaciado, jerarquía visual, densidad** → `layout-design-system`
- **traducciones, scopes, cambio de idioma** → `transloco-i18n`
- **widget de dashboard** → `catalyst-widget-creator`
- **componentes Spartan** (Brain/Helm) → `spartan`
- **"dónde va este fichero"** → `catalyst-project-structure`
- **revisión de coherencia** de un módulo cerrado → `catalyst-review-module`
- **autoría de stories** en `@aurora/components` → `catalyst-component-story-composer`

Regla dura del proyecto, repetida muchas veces: la **cabecera de página** (icono + título +
subtítulo) reutiliza el patrón de `/dashboard` en **todas** las pantallas.

> Esta rule existe porque `frontend/CLAUDE.md` es un `CLAUDE.md` anidado: se carga al leer un
> fichero de `frontend/`, pero **no se re-inyecta tras un `/compact`**. La rule sí se re-evalúa en
> cada lectura posterior. Por eso enruta en vez de duplicar: la tabla canónica es la del
> `CLAUDE.md`, y duplicarla aquí se desincronizaría.
