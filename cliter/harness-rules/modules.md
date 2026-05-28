---
scope: project
bounded_contexts: []
last_updated: 2026-05-28
keywords:
  - shadow module
  - módulo paralelo
  - aurora-catalyst-generated
  - archivo generado editable
  - generated file editable
  - origin reconciliation
  - three-way merge
  - barrel-and-spread
  - registro de flow
  - flow registration
  - architecture-checkpoint
paths:
  - backend/src/@app/**/*.module.ts
  - backend/src/@api/**/*.module.ts
  - frontend/src/app/modules/admin/apps/**/*.module.ts
---

# Módulos y archivos generados

> **Glosario**:
>
> - **Archivo generado**: archivo emitido por `catalyst generate` que lleva la cabecera
>   `@aurora-catalyst-generated`.
> - **Shadow module**: módulo paralelo creado al lado de uno generado para alojar código
>   hand-written "sin tocar el generado". Anti-patrón.
> - **`.origin`**: snapshot de la última salida del template. Sustenta el three-way merge en regen.
> - **Barrel-and-spread**: patrón de registro de un flow handcrafted exportando sus piezas desde un
>   barrel e incorporándolas por spread en el array correspondiente del módulo generado del BC.

---

## HR-MODULES-001 — Shadow Module Antipattern

| Campo     | Valor                                                                    |
| --------- | ------------------------------------------------------------------------ |
| Estado    | `active`                                                                 |
| Severidad | `blocking`                                                               |
| Origen    | auto-memory `feedback_shadow_module_antipattern.md` (originSessionId 93db189a) |

### Enunciado

Cuando una funcionalidad pertenece a un módulo emitido por `catalyst generate`, se implementa
EDITANDO el módulo generado en sitio. La cabecera `@aurora-catalyst-generated` es **metadata sobre
el origen del archivo, NO una valla**. El sistema `.origin` + content-hash hace un three-way merge
en cada regen (codegen / customización del dev / sesión IA): el archivo editado actual vs el
snapshot `.origin` vs la nueva salida del template. Crear un módulo paralelo "para no tocar el
generado" fragmenta el dominio, duplica nombres (`OAuthModule` + `OauthModule`) y produce confusión
en runtime. NUNCA se hace.

### Casos exhaustivos

| #   | Situación                                                                       | ¿Permitido? | Acción correcta                                                                                          |
| --- | ------------------------------------------------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------- |
| 1   | Añadir lógica a un handler/resolver de un módulo generado                        | SÍ          | Editar el archivo generado en sitio; `.origin` reconcilia en la próxima regen.                           |
| 2   | Registrar un flow handcrafted nuevo dentro del BC                                | SÍ          | Registrarlo por **barrel-and-spread** en el `<bc>.module.ts` generado (no en un `<flow>.module.ts`).     |
| 3   | Crear `<bc>-custom.module.ts` paralelo "para no tocar el generado"               | **NO**      | Editar el generado directamente; `.origin` reconcilia. El módulo paralelo es el anti-patrón a evitar.    |
| 4   | El cambio pertenece al CLI/generador, no a la solución concreta                  | —           | Cambiar a `/catalyst-dev-mode framework` y tocar el template `.eta`, no el archivo generado.             |

### Anchor patterns

Un futuro guard debe vigilar:

- Creación de un nuevo `*.module.ts` cuyo nombre sea una variante de un módulo generado ya existente
  en el mismo directorio (p. ej. `oauth.module.ts` junto a `o-auth.module.ts`, o `*-custom.module.ts`).
- `Write` de un archivo NUEVO bajo `backend/src/@(api|app|aurora|bridges)/...`: lo intercepta el hook
  `.claude/hooks/architecture-checkpoint.ts`, un guard **ya existente** que bloquea el primer `Write`
  a un archivo nuevo en esas rutas para forzar la consulta de la estructura del proyecto ANTES de
  crear shadow files. No es un anchor por verificar: el hook existe y opera hoy.
- Comentarios `// manually maintained, re-apply after regen` ausentes en piezas hand-written dentro
  de un archivo generado (señal de que la intención de customización no quedó marcada).

### Reglas relacionadas

- **HR-CODEGEN-001** — los archivos `@aurora-catalyst-generated` son editables; `.origin` reconcilia
  en cada regen. Es el fundamento técnico que hace innecesario el shadow module.
