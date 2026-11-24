# Design: add-hub-app-edit

## Context

El módulo `hub/app` se generó con una versión anterior del template del CLI que no emitía el flujo de edición; el template actual (`aurora-catalyst-cli/src/templates/codegen/frontend/module/__module_name__/`) sí lo emite completo. Los archivos del módulo acumulan divergencia manual valiosa (diálogo one-time de credenciales — D6, campo `redirectUri`, guards de permisos en rutas, warning de borrado), así que regenerar implicaría una reconciliación `.origin` pesada. El backend tiene `hubUpdateAppById` operativo desde el origen (el `excludedOperations: update` del YAML solo excluye el bulk `hubUpdateApps`), y el list component ya contiene la rama de update en `onDialogSave` y los signals `dialogMode`/`dialogInitial`.

Restricciones de dominio: `code` es el `client_id` OAuth público del satélite y `applicationId` el vínculo 1:1 con su `OAuthApplication` — ambos inmutables tras el registro (asumido por BR-HUB-APP-006/009/012 pero no forzado en código hoy). `redirectUri` solo existe como dato de provisión en el create; los registros no lo persisten.

## Goals / Non-Goals

**Goals:**

- Editar metadatos mutables de una app registrada desde el listado (name, description, url, icon, color, sort).
- Activar/desactivar una app (`isActive`) desde el diálogo de edición.
- Inmutabilidad extremo a extremo de `code` y `applicationId`: UI deshabilitada + strip en el handler.
- Alinear los archivos editados con la forma del template actual del CLI para minimizar futuros diffs de reconciliación.

**Non-Goals:**

- No regenerar el módulo con `catalyst generate` (la divergencia manual lo hace antieconómico).
- No tocar `blueprint/hub/app.aurora.yaml` (es correcto tal cual).
- No habilitar el bulk update (`hubUpdateApps`) ni añadir validación de `redirectUri` en edit.
- No reprovisionar OAuth desde el update (BR-HUB-APP-009 caso 4).
- No migrar el form a Signal Forms (migración planificada aparte).

## Decisions

### D1 — Edición manual alineada al template, no regeneración (HR-CODEGEN-001)

Se editan directamente los archivos `@aurora-catalyst-generated`, copiando la forma exacta del template actual (ítem Edit del actions cell, `onEdit` con `shell.fetchForEdit`). Alternativa considerada: `catalyst generate --force` + reconciliación `.origin` — descartada porque las divergencias manuales (H1/H2) obligarían a re-aplicar a mano más código del que se gana, con riesgo de perder el diálogo de credenciales. HR-CODEGEN-001 respalda la edición directa del generado.

### D2 — `fetchForEdit` para cargar el initial del diálogo

`onEdit` no usa la fila del listado como `initial`: llama a `shell.fetchForEdit(app.id)` (patrón del template actual y de la referencia viva `o-auth/application`). Razón: la fila viene del paginate y puede estar truncada o desactualizada; el fetch fresco garantiza el registro completo. Coste: una query extra por apertura de diálogo — aceptable y consistente con el resto del producto.

### D3 — Inmutabilidad por strip silencioso, no por excepción

En `HubUpdateAppByIdHandler.main`, antes del `Obj.diff`: `delete payload.code; delete payload.applicationId;`. Alternativa considerada: lanzar `BadRequestException` si llegan — descartada por decisión del usuario: el strip es idempotente, no rompe clientes que reenvían el objeto completo (patrón habitual de los forms), y convierte la inmutabilidad en un invariante estructural en vez de un error de runtime. El GraphQL input no cambia (los campos siguen siendo aceptados sintácticamente, ignorados semánticamente). Esto crea la regla nueva declarada en la proposal (sección Nuevas); las BR-HUB-APP-006/009/012 se mantienen y quedan reforzadas.

### D4 — Form consciente del modo vía `effect` existente

El form ya recibe `mode` y resetea con `initial`. Se añade en el `effect` existente: si `mode === 'edit'`, se deshabilitan (`disable()`) los controles `code` Y `redirectUri` — un control disabled queda fuera de `form.value` y de la validación, así el payload ni siquiera los envía. `redirectUri` además se oculta con `@if (mode() === 'new')`. `isActive` gana un `HlmSwitch` siguiendo el markup que el template actual emite para booleans. Alternativa: dos forms separados (create/edit) — descartada: duplica 200 líneas de template por dos diferencias puntuales.

> Ajuste descubierto en verificación funcional: el plan original era solo `clearValidators` sobre `redirectUri`, pero el control habilitado seguía viajando en `form.value` y `HubUpdateAppByIdInput` no define ese campo → GraphQL 400 en la mutación. `disable()` es la solución correcta (mismo mecanismo que `code`).

### D5 — Estrategia de tests y runner

- **Backend (TDD)**: test unitario del handler en `hub-update-app-by-id.handler.spec.ts` — payload con `code`/`applicationId` distintos a los persistidos → el service de update recibe un objeto SIN esos campos; los demás campos pasan. Runner: `pnpm --filter aurora-backend test -- --testPathPattern hub-update-app-by-id` (ajustar el nombre del paquete al `package.json` real del workspace backend en apply).
- **Frontend**: el form es DUMB (sin CVA, sin data-access) — test de componente ligero solo si el workspace ya tiene harness para ello; en su defecto, la lógica de modo (disable/validators) se cubre por code-review + smoke manual, consistente con la limitación conocida de Jest+ESM en clases decoradas y con el resto del módulo (sin specs de componentes hub/app hoy).

## Risks / Trade-offs

- [El strip silencioso puede ocultar un bug de cliente que "cree" haber cambiado `code`] → El response del update devuelve el registro persistido (re-fetch del handler), así el cliente ve el valor real; la UI además deshabilita el campo.
- [Drift del template crece: los archivos editados se separan más del `.origin` antiguo] → Mitigado alineando el markup/firmas con el template ACTUAL — la próxima regeneración producirá un diff mínimo o nulo en estas zonas.
- [`fetchForEdit` podría no incluir algún campo del form (p. ej. relación `application`)] → El detail-config comparte el fragment `fields` del list (incluye `isActive` y `application { id code name }`); verificación explícita en apply.
- [Claves i18n faltantes romperían el título dinámico del diálogo] → Tarea explícita de i18n con verificación de todos los idiomas del scope `hub`.

## Open Questions

(ninguna — la decisión strip vs excepción quedó resuelta por el usuario en exploración)
