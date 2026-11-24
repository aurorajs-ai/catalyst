---
id: T-375
title: >-
  Secciones de relación en pestañas del detalle y contactos dentro de la
  sociedad
status: Done
assignee: []
created_date: '2026-11-08T09:35:00Z'
updated_date: '2026-11-08T09:37:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:business-partner-portal
milestone: m-30
dependencies: []
references:
  - https://github.com/avvale/aurora-catalyst/pull/661
priority: medium
type: feature
ordinal: 247001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Los contactos de la sociedad tenían una pantalla propia en el menú. El dueño pidió gestionarlos desde la ficha de la sociedad con un grid-elements-manager y repartir la ficha en pestañas: DETALLE DE LA SOCIEDAD, CONTACTOS, PARTNERS y CAMPOS EXTRACCIÓN SOCIEDAD. El generador solo repartía campos en pestañas (widget.tab); las secciones de relación siempre iban debajo del formulario.

Experimento T-351: sigue doc-14 (vía directa con plan). Toca framework (packages/cli), así que queda fuera del recuento de T-351.

Test command: pnpm cli:test
Files to touch: packages/cli/src/generator/domain/property-filters.ts, packages/cli/src/generator/handlers/front.handler.ts, blueprint/business-partner-portal/legal-entity.aurora.yaml, frontend/src/app/domains/admin/apps/business-partner-portal/legal-entity/features/legal-entity-detail.component.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Una relación grid-elements-manager o grid-select-multiple-elements con widget.tab se pinta dentro de esa pestaña del detalle (documentado en front-presentation.md)
- [x] #2 Una relación sin widget.tab se pinta igual que antes
- [x] #3 En alta no aparece ninguna pestaña de relación
- [x] #4 La ficha de la sociedad muestra DETALLE · CONTACTOS · PARTNERS · CAMPOS EXTRACCIÓN SOCIEDAD y los contactos se crean y editan desde la sociedad
- [x] #5 «Contactos de sociedad» ya no está en el menú; el proceso set-up-legal-entity lo refleja (revisado con /processes:check)
- [x] #6 Revisado con /business-rules:check — sin cambios
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
# Pestañas para las secciones de relación del detalle (generador) + ficha de la sociedad

Experimento T-351: sigue doc-14 (vía directa con plan). Complex: orden explícita del dueño de no
usar SDD. Toca framework (`packages/cli`), así que queda fuera del recuento de T-351.

## 1. Consulta de catálogos

- Reglas de negocio: BR-BPP-LEGAL-ENTITY-004 (activa; elegibilidad para la ingesta). No la toca.
  Las 001–003 están derogadas.
- Reglas del harness: `packages/cli/**` no tiene reglas en `byPath`. Los ficheros generados en
  `frontend/src/app/domains/admin/apps/**` tienen HR-BARRELS-001..005 (imports por barrel).
- Sin contradicciones ni VIOLATE.

## 2. Declaraciones

- Procesos: `business-partner-portal.set-up-legal-entity` — modifica. El paso
  `business-partner-portal.legal-entity-contact` sale: los contactos se gestionan dentro de la
  pantalla de la sociedad.
- Reglas de negocio: None.
- Reglas del harness: HR-BARRELS-001..005 COMPLY (el código generado importa por barrel).

## 3. Diseño

### Artefacto arquitectónico (cambio de la forma de las plantillas)

- **Hueco medido:** `widget.tab` (SPEC-12, `model.ts:220`) solo reparte campos. Las secciones
  `grid-elements-manager` y `grid-select-multiple-elements` se pintan siempre como tarjetas fuera
  del formulario (`__module_name__-detail.component.ts.eta:428-466`). La pantalla de la sociedad no
  se puede declarar con pestañas.
- **Qué ya existe:** las pestañas YAML (solo campos), las pestañas de grupos de campos
  personalizados (`custom-field-layout.ts`) y la pestaña sintética «main». Ninguna admite una
  sección de relación. No hay otro mecanismo que lo cubra.
- **Impacto:** cambian `form-body.eta`, `__module_name__-form.component.ts.eta`,
  `property-filters.ts` (lista de pestañas) y el detalle. `form-embed` no cambia: las relaciones
  solo existen en el detalle. Ningún `*.aurora.yaml` usa hoy `widget.tab`, así que ningún módulo
  existente cambia al regenerar.
- **Documentación:** sección nueva «Form tabs — `widget.tab`» en
  `.claude/skills/catalyst-schema/front-presentation.md`; regla en el auditor de formularios
  (`frontend/.claude/skills/catalyst-form-composer-auditor/`, y su copia fuente en
  `packages/cli/src/templates/...`); escenarios en `openspec/specs/frontend-module-generator/spec.md`.

### Enfoques

- **A. Proyección de contenido (elegido).** El formulario declara un hueco
  `<ng-content select="[auFormTab=<id>]">` dentro del panel de cada pestaña de relación. El detalle
  proyecta en ese hueco la tarjeta que ya genera hoy. `activeTab`, los `HasErrors` y las pestañas de
  campos personalizados se quedan en el formulario, sin cambios. El contenido proyectado sigue en el
  contexto del detalle (`parentId`, `<rel>Pivot`, `t`).
- **B. Mover las pestañas al detalle.** Hay que mover `activeTab`, los `HasErrors` (leen la
  `signalForm`) y las pestañas de grupos. Es mucho más invasivo y duplica la lógica con
  `form-embed`. Descartado.

### Decisiones del enfoque A

1. **El `<form>` envuelve solo los paneles de campos.** Estructura: `hlmTabs` → lista de pestañas →
   `<form id>` con los paneles de campos → paneles de relación fuera del `<form>`. Así un botón de
   una lista embebida no envía el formulario. El botón Guardar sigue con `form="<id>"`.
2. **Modo alta (`new`).** Una sección de relación necesita el id del padre. En alta no se pinta la
   pestaña de relación (ni el disparador ni el panel), igual que hoy no se pinta la tarjeta.
3. **Pestaña inicial.** `activeTab` arranca en la primera pestaña con campos. El formulario de
   captura de campos personalizados va también a la primera pestaña con campos, no a la índice 0.
4. **Pestaña solo de relación.** No emite `<tab>HasErrors` (no tiene campos que validar).
5. **Orden y etiquetas.** Sin cambios en el contrato: orden de primera aparición tras `detailSort`;
   etiqueta con la clave i18n `<bc>.<mod>.<TabPascal>`.
6. **Una pestaña puede mezclar** campos y una sección de relación: la sección va debajo de la
   rejilla de campos, dentro del mismo panel y fuera del `<form>`. (Se implementa solo si sale gratis
   del diseño; si no, queda fuera y la YAML usa una pestaña por relación.)

### Pantalla de la sociedad (consumidor)

- YAML `legal-entity.aurora.yaml`: `widget.tab: detail` en cada campo del formulario,
  `widget.tab: contacts` en `contacts`, `widget.tab: businessPartners` en `businessPartners`,
  `widget.tab: extractionFields` en `extractionFields`, con `detailSort` para el orden
  DETALLE · CONTACTOS · PARTNERS · CAMPOS EXTRACCIÓN SOCIEDAD.
- `catalyst generate` del módulo y conciliación `.origin` (conservar `#region customizations`). La
  regeneración añade la sección de contactos, que hoy falta.
- Claves i18n es/en de las cuatro pestañas.
- Quitar «Contactos de sociedad» del menú (`business-partner-portal.navigation.ts`).
- Pasada de `catalyst-form-composer-auditor` sobre el formulario de la sociedad; sus ajustes van a la
  YAML (`group`, `span`, `detailSort`).

### Estrategia de test

- Generador: mocha en `packages/cli` (`pnpm cli:test`), tests de cadena sobre las plantillas
  renderizadas y sobre `property-filters`, con un fixture YAML nuevo de tabs + relaciones.
- Frontend: `npx ng test --watch=false --include <spec>` y `npx tsc -p tsconfig.app.json --noEmit`.
- Comprobación en el navegador con `pnpm dev` desde el worktree.

## 4. Pasos (TDD)

1. Test rojo en `property-filters.test.ts`: la lista de pestañas marca las de relación; la primera
   pestaña con campos se calcula bien. Implementación en `property-filters.ts`.
2. Test rojo de la plantilla del formulario: paneles de relación con `ng-content`, fuera del
   `<form>`, ocultos en alta, sin `HasErrors`. Implementación en `form-body.eta` y
   `__module_name__-form.component.ts.eta`.
3. Test rojo de la plantilla del detalle: las tarjetas de relación con tab se proyectan dentro del
   formulario con `auFormTab`; las que no tienen tab siguen igual. Implementación en
   `__module_name__-detail.component.ts.eta`, `view-frame-tabbed.eta` y el parcial
   `grid-elements-manager.eta`.
4. Test de no regresión: un módulo sin `widget.tab` en relaciones genera lo mismo que antes.
5. Documentación (skill de schema, auditor, spec de OpenSpec) y espejo del packager.
6. YAML de la sociedad, `catalyst generate`, conciliación, i18n, menú, proceso.
7. Auditor de formularios sobre la sociedad y ajustes en la YAML.
8. Puertas: judgment-day (dos jueces, adenda de conformidad), `/code-review high` (toca
   `packages/`), comprobación de requisitos de dominio en contexto nuevo (Complex de doc-14).

## Criterios de aceptación

- [ ] Una relación `grid-elements-manager` o `grid-select-multiple-elements` con `widget.tab` se
      pinta dentro de esa pestaña del detalle (documentado en `front-presentation.md`).
- [ ] Una relación sin `widget.tab` se pinta igual que antes.
- [ ] En alta no aparece ninguna pestaña de relación.
- [ ] La ficha de la sociedad muestra DETALLE · CONTACTOS · PARTNERS · CAMPOS EXTRACCIÓN SOCIEDAD,
      y los contactos se crean y editan desde la sociedad.
- [ ] «Contactos de sociedad» ya no está en el menú; el proceso `set-up-legal-entity` lo refleja
      (revisado con `/processes:check`).
- [ ] Revisado con `/business-rules:check` — sin cambios.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
## Registro de ejecución

- **Modo:** supervisada — orden explícita del dueño de vía directa con doc-14 sobre un cambio Complex del generador
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 4 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #661
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Generador: una relación grid-elements-manager o grid-select-multiple-elements con widget.tab se proyecta dentro de su pestaña del detalle, solo en edición; una pestaña que mezcla campos y relación es error de generación. Sociedad: pestañas Detalle · Contactos · Partners · Campos de extracción; contactos gestionados desde la pestaña (con selector de idioma); fuera del menú; proceso, CONTEXT.md y manual actualizados. Revisión: judgment-day (2 rondas), /code-review high, revisión de dominio, prueba en navegador. Fuera de alcance: las listas embebidas cambian la miga de pan de la página (ya pasaba antes).
<!-- SECTION:FINAL_SUMMARY:END -->
