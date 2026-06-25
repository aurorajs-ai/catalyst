## Context

El frontend de aurora-catalyst no consume Spartan como paquete de componentes estilados: **vendoriza** toda la capa `helm` dentro del repo en `frontend/libs/ui/` (54 primitivos, ~366 ficheros `.ts`, 154 importan `@spartan-ng/brain`), expuesta vía el alias `@spartan-ng/helm/*` en `tsconfig` paths. El código de app (~95 ficheros) consume esos wrappers locales; solo 2 puntos consumen `brain` directo (`sonner`/`toast` y `provideUtcDateAdapter`). El preset global vive en `src/styles.css` como `@import '@spartan-ng/brain/hlm-tailwind-preset.css'`. `components.json`: `{ componentsPath: "libs/ui", importAlias: "@spartan-ng/helm" }`.

Hoy `@spartan-ng/brain` y `@spartan-ng/cli` están en `0.0.1-alpha.711`. La capa `helm` clonada está **fuertemente customizada** (8 commits post-alta con cambios semánticos): sistema `field/` reescrito con `BrnFieldA11yService`, `checkbox` con `forceInvalid`/`inputId`, `combobox` con `ariaInvalidOverride`, el componente propio `hlm-alert-dialog-media`, 3 sub-componentes propios en `date-picker`, señales de validación en `radio-group`, `slider` en blanco. No llevan cabecera `@generated`: son código propio.

Restricciones favorables ya verificadas: el stack está en **Tailwind 4.3**, **Angular 22** y **CDK 22**, todos compatibles con el rango de peer deps de Spartan v1 (`@angular/* >=21 <23`, `tailwindcss >=4`). La migración Tailwind v3→v4 — el mayor workstream típico de este salto — **no aplica**.

## Goals / Non-Goals

**Goals:**
- Dejar `@spartan-ng/brain` y `@spartan-ng/cli` en `1.0.1` estable.
- Sustituir la capa `helm` clonada por `helm` **stock de v1** regenerado, eliminando el clon divergente que el equipo mantenía a mano.
- Dejar el frontend compilando en verde y con paridad funcional/visual en los primitivos núcleo.

**Non-Goals:**
- NO se hace reconciliación quirúrgica previa de las customizaciones (decisión explícita del responsable: regenerar "a capón" y arreglar después lo que rompa).
- NO se migra Tailwind (ya está en v4).
- NO se tocan backend ni dominio.
- NO se rediseña la UI: el objetivo es paridad, no rediseño.

## Decisions

### D1 — Regeneración stock "a capón" sobre reconciliación quirúrgica
**Elegido:** borrar `frontend/libs/ui/` y regenerar los 54 primitivos stock desde el CLI v1; luego arreglar la cascada de errores guiados por `tsc`/`ng build`.
**Alternativa descartada (hand-port / hybrid):** parchear a mano cada uno de los 154 ficheros preservando las customizaciones. Es lo que recomendaría la prudencia (la capa está muy customizada), pero el responsable prioriza dejar de mantener un clon divergente y aceptar el coste de reconstruir lo imprescindible. Razón: menos código propio a mantener a largo plazo; el compilador da una lista exhaustiva y determinista de qué romper-arreglar.

### D2 — `healthcheck` antes de regenerar
**Elegido:** ejecutar `ng g @spartan-ng/cli:healthcheck` tras el bump y antes/junto a la regeneración. Auto-corrige rutas de import y APIs deprecadas conocidas, reduciendo el ruido manual.
**Nota:** `healthcheck` no detecta `<label>` ausentes en `radio` ni cambios de DOM en `checkbox`; esos se arreglan a mano.

### D3 — Bypass del cooldown de pnpm puntual, no permanente
**Elegido:** instalar con `pnpm add @spartan-ng/brain@1.0.1 @spartan-ng/cli@1.0.1 --config.minimumReleaseAge=0` (override de un solo uso). `minimumReleaseAge=1440` es el **default de pnpm 11** (protección supply-chain), no una config del equipo.
**Alternativa:** fijar `@1.0.1` en `minimumReleaseAgeExclude` de `pnpm-workspace.yaml`. Más persistente pero deja la protección aflojada; las entradas alpha actuales (`@0.0.1-alpha.711`) quedarán obsoletas y conviene limpiarlas.

### D4 — Aislar en branch + verificación guiada por build
**Elegido:** trabajar en branch dedicada; la verdad de "qué rompió" la da `pnpm --filter aurora-front build` + typecheck, no la inspección manual previa. Tras el build verde, smoke visual de los primitivos de mayor riesgo.

### Breaking changes de v1 a manejar (base técnica de la cascada)
| Área | Cambio v1 | Acción |
| --- | --- | --- |
| Preset CSS | export JS eliminado → `@import '...preset.css'` | actualizar `styles.css` |
| Checkbox | reescrito a `<button>` (sin `<input>` interno) | arreglar selectores/tests; API `forceInvalid` propia desaparece |
| Radio group | ya no autogenera `<label>` | añadir `<label>`/`hlm-label` explícito |
| Tooltip | input `disabled` renombrado | el clon ya usaba `tooltipDisabled` (v1) — verificar |
| Select | `0` pasa a ser valor válido | revisar guardas `*ngIf="value"` |
| Dialog/Alert-dialog | selectores legacy eliminados | actualizar usos; `hlm-alert-dialog-media` propio desaparece |
| Todos | `@Input()` → `input()`/`model()` (signal) | plantillas suelen seguir igual |
| Command | `@ngneat/cmdk` → `@ngexpert/cmdk` | revisar si se usa command |

## Risks / Trade-offs

- **[Pérdida de la integración de validación custom de `field`]** → Mitigación: v1 trae `brain/field` maduro nativo; el caso esperado es refactorizar los consumidores a la API nativa. Si v1 no cubre algún caso, se reconstruye el wrapper mínimo encima del stock.
- **[Regresión funcional en formularios — 66-85 plantillas usan `hlm-field`/`hlm-field-error`]** → Mitigación: smoke visual obligatorio de formularios de creación/edición tras build verde; es el área de mayor blast radius.
- **[Componentes propios huérfanos (`hlm-alert-dialog-media`, subs de `date-picker`) rompen plantillas]** → Mitigación: el build los lista; decidir caso por caso reconstruir vs refactorizar el consumidor (la estrategia elegida es arreglar reactivamente).
- **[Checkbox `<button>` rompe selectores/tests que apuntan a `input[type=checkbox]`]** → Mitigación: actualizar selectores a rol ARIA o al elemento `brn-checkbox`.
- **[`0` válido en select cambia comportamiento silenciosamente]** → Mitigación: grep de guardas truthy sobre valores de select.
- **[Regenerar pisa el `slider bg-white` y otros cosméticos]** → Mitigación: re-aplicar tras smoke visual si se detecta el cambio.
- **[Coste mayor que un hand-port si v1 NO cubre las features custom]** → Trade-off aceptado conscientemente por el responsable.

## Migration Plan

1. Branch desde la actual (p. ej. `chore/upgrade-spartan-ng-v1`).
2. `pnpm --filter aurora-front add @spartan-ng/brain@1.0.1 @spartan-ng/cli@1.0.1 --config.minimumReleaseAge=0` (o vía `minimumReleaseAgeExclude`). Limpiar las entradas alpha obsoletas del exclude.
3. Actualizar `frontend/src/styles.css` al `@import` del preset CSS de v1.
4. `ng g @spartan-ng/cli:healthcheck` y aplicar sus fixes.
5. Borrar `frontend/libs/ui/` y regenerar los 54 primitivos stock con el CLI v1 (respetando `components.json`).
6. `pnpm --filter aurora-front build` (+ typecheck). Iterar sobre la cascada de errores: APIs propias eliminadas, checkbox `<button>`, valor `0` en select, labels de radio, selectores legacy, componentes huérfanos.
7. Smoke visual de los primitivos de riesgo: formularios (`hlm-field`), `date-picker`, `dialog`/`alert-dialog`, `checkbox`, `select`, `radio-group`.
8. Gate de verificación de tier Complex (`judgment-day`) sobre el diff antes de cerrar.

**Rollback:** descartar la branch. La protección del cooldown de pnpm vuelve sola al no usar el override; revertir el `package.json`/lockfile restaura `alpha.711`.

## Open Questions

- ¿Qué subconjunto exacto de las customizaciones (`field`/a11y, `forceInvalid`) ya está cubierto nativamente por `brain/field` de v1? Se resuelve durante el paso 6 comparando el stock regenerado contra los usos del consumidor.
- ¿Se usa el primitivo `command` en algún punto (migración `@ngneat`→`@ngexpert/cmdk`)? Verificar en el barrido de la cascada.
