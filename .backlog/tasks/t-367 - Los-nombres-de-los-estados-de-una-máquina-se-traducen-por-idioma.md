---
id: T-367
title: Los nombres de los estados de una máquina se traducen por idioma
status: Done
assignee: []
created_date: '2026-11-05T19:36:00Z'
updated_date: '2026-11-06T22:56:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:automation
  - bc:business-partner-portal
dependencies: []
priority: medium
type: enhancement
ordinal: 239001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el nombre de un estado es un único varchar para todos los idiomas. El listado, la etiqueta, el detalle y la línea de tiempo de la factura pintan state.name tal cual, sin traducir.
Evidencia: state-machine-state.aurora.yaml (name varchar 128); la registración siembra los nombres en inglés (business-partner-portal-purchase-invoice-header-state-machine.registration.ts:71); purchase-invoice-header.columns.ts:44 pinta row.state?.name.
Decisión de la sesión (2026-11-05): estrategia i18n embedded (jsonb nameI18n), igual que tools/custom-field-option; el front resuelve el idioma con resolveI18nValue; la columna de estado del listado ordena por state.sort, no por el nombre. Un estado nuevo del cliente también se traduce.

Experimento: vía directa con plan (doc-14). Escribir el Implementation Plan antes de la primera delegación. Antes de push: node scripts/packager/publish.mjs si cambia código espejado.

Test command: pnpm --filter aurora-back test src/@app/automation/

Files to touch:
- blueprint/automation/state-machine-state.aurora.yaml
- blueprint/automation/business-rules/state-machine.md
- blueprint/automation/CONTEXT.md
- backend/src/@app/automation/state-machine-state/
- backend/src/@api/automation/state-machine-state/
- backend/src/@bridges/automation/state-machine/
- backend/src/@api/graphql.ts
- backend/src/database/migrations/
- backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.ts
- backend/src/@app/fixture/shared/services/fixture-state-machine.registration.ts
- frontend/src/app/domains/admin/apps/automation/state-machine-state/
- frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/
- frontend/src/app/aurora.types.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El nombre de un estado se guarda por idioma (nameI18n) y los nombres actuales pasan al idioma base en una migración, sin perder ninguno
- [x] #2 La pantalla de estados permite escribir el nombre en cada idioma del panel, también en los estados que crea el cliente
- [x] #3 El listado, la etiqueta, el detalle y la línea de tiempo de la factura muestran el nombre del estado en el idioma del panel
- [x] #4 La columna de estado del listado de facturas ordena por el orden del estado (sort)
- [x] #5 La registración siembra los nombres de los estados en los idiomas del producto y no pisa un nombre que el cliente ya editó
- [x] #6 Procesos y reglas de negocio de automation revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #7 Procesos y reglas de negocio de business-partner-portal revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Experimento T-351: vía directa con plan (doc-14). Sin SDD.

## 1. Catálogos consultados
- Reglas de negocio automation: BR-AUTOMATION-STATE-MACHINE-001 (name y color editables en un estado mínimo), -003 (el error de transición lleva los nombres de los estados), -005 (la registración asegura y nunca pisa name/color/sort). Ninguna contradicción.
- Reglas de negocio business-partner-portal: -051, -035, -024 no nombran el nombre del estado. Ninguna contradicción.
- Reglas del harness (byPath de los ficheros previstos): HR-CODEGEN-001, HR-BARRELS-001..005, HR-BRIDGES-001..004, HR-MODES-001, HR-PERSISTENCE-001, HR-ACL-001, HR-FLOWS-001. Ningún VIOLATE.

## 2. Declaraciones
- Procesos: automation.shape-lifecycle — revisar (el paso state-machine-state edita el nombre por idioma; sin cambio de pasos previsto). business-partner-portal: None.
- Reglas de negocio: BR-AUTOMATION-STATE-MACHINE-005 extiende (la declaración lleva el nombre por idioma; sigue siendo solo inserción). BR-AUTOMATION-STATE-MACHINE-001 mantiene (texto: name → nameI18n). BR-AUTOMATION-STATE-MACHINE-003 mantiene (el error resuelve el nombre en un idioma).
- Reglas del harness: HR-CODEGEN-001 COMPLY (regenerar y conciliar .origin). HR-BARRELS-001 COMPLY (las registraciones importan del barrel de @bridges). HR-BRIDGES-001 COMPLY (el contrato del puerto cambia dentro de @bridges). Resto: no aplica.

## 3. Diseño
- YAML: state-machine-state pasa a `i18nStrategy: embedded` y `name` a `isI18n: true`, igual que tools/custom-field-option. El generador deriva name_i18n (jsonb), name_i18n_search_text y translated_locales.
- Migración (pnpm db:generate + paso --custom de datos), sin perder ningún nombre:
  - A (elegida): los estados que siembran las registraciones (por entityType de la máquina + code) reciben su mapa {es, en} del producto; cualquier otro estado (creado por el cliente) recibe su name actual bajo el idioma base `es`. Pro: el dato queda correcto en ambos idiomas. Contra: la migración repite los literales de las registraciones.
  - B: todo name actual va a `es`. Pro: trivial. Contra: "Received" queda guardado como texto español.
- Registración: la declaración pasa de `name: string` a `nameI18n: Record<lang, string>` con es y en. El registrador sigue siendo solo inserción (BR-005): no pisa un nombre editado porque no escribe filas existentes.
- Lecturas backend: el snapshot del puerto lleva nameI18n; el error del transicionador resuelve el nombre en el idioma base y, si falta, el code; la búsqueda de opciones de estado del motor de reglas pasa de iLike sobre name a iLike sobre nameI18nSearchText.
- Front: todo lector de state.name usa resolveI18nValue (listado, etiqueta, detalle, línea de tiempo de la factura; columnas de transición, historial y stateful-item; selects de la transición). La columna de estado del listado de facturas usa id `state.sort` (ordena por sort) y deja de buscar por texto.
- Pantalla de estados: formulario de un idioma por pantalla con rutas :langId y columna de traducciones, como custom-field-option.
- Tests: Vitest backend (`pnpm --filter aurora-back test src/@app/automation/` y los specs de @bridges y de las registraciones); specs front acotados con `ng test --include`.

## 4. Pasos (TDD: test que falla antes de cada implementación)
1. YAML + `catalyst generate` del módulo state-machine-state (back y front); conciliar .origin.
2. Migración de esquema + migración de datos; test: un estado mínimo y uno del cliente conservan el nombre.
3. Puerto y registrador: spec que falla con nameI18n; implementación; registraciones BPP y fixture con es/en.
4. Lectores backend: specs del transicionador y del servicio de opciones de estado.
5. Front de la pantalla de estados (formulario por idioma, traducciones).
6. Front de la factura y del resto de lectores; columna de estado con sort.
7. Reglas (BR-001, -003, -005), CONTEXT.md de automation, /processes:check y /business-rules:check de los dos BC.
8. node scripts/packager/publish.mjs (automation y BPP se espejan); Prettier y lint de barrels.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Decisión del propietario (2026-11-05): migración opción A. Las filas existentes de estados sembrados (máquina por entityType + code) reciben su mapa {es, en} del producto; cualquier otra fila recibe su name actual bajo el idioma base es. Solo afecta a las filas que existen al ejecutar la migración.

judgment-day (doc-14): ronda 1, dos jueces: 2 hallazgos graves verificados (banco de carga leía la columna name eliminada; manual pedía filtrar por la columna Estado) + 1 test tautológico; 1 WARNING real refutado como preexistente (el formulario de estados no tiene máquina ni categoría, igual en origin/main). Rejuicio (un juez): 1 hallazgo grave verificado (el espejo del packager no se republicó tras la corrección), resuelto con publish.mjs; test:packager 509/509. JUDGMENT: APPROVED.

## Registro de ejecución

- **Modo:** supervisada — tarea Complex del experimento doc-14, trabajada en sesión con el propietario
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 4 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 3 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #653

Notas doc-14 adicionales: /code-review high dio 1 hallazgo grave verificado (la migración no traducía EXTENSION_IN_PROGRESS y EXTENSION_FAILED, sembrados por la migración 20261018195608), corregido y probado. El orquestador corrigió además una violación de la convención del catálogo (había editado el enunciado de BR-003 y BR-005): el comportamiento nuevo pasó a BR-AUTOMATION-STATE-MACHINE-008. Intervenciones humanas: opción A de la migración, aprobación de las correcciones de la ronda 1, nota de la PR para proyectos instalados.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-06T00:04:00Z

---

Evidencia de cierre (PR #653):
- #1: state-machine-state.aurora.yaml (isI18n) + migración 20261105225330_state-machine-state-name-i18n (añade, rellena, elimina name en una transacción); probada en PostgreSQL desechable. Documentado en BR-AUTOMATION-STATE-MACHINE-008.
- #2: rutas new/edit/:id/:langId, formulario por idioma y columna de traducciones (frontend/.../automation/state-machine-state/); handlers validan las claves de idioma. Documentado en BR-008 y CONTEXT.md de automation.
- #3: etiqueta de estado con resolveI18nValue y langChanges$ (purchase-invoice-header-state-badge.component.ts), usada por listado, detalle y línea de tiempo; specs en verde.
- #4: columna id state.sort, sortable (purchase-invoice-header.columns.ts).
- #5: registraciones BPP y fixture con es/en; registrador solo inserción. Documentado en BR-008 (extiende BR-005).
- #6: automation — procesos sin cambios; reglas actualizadas BR-AUTOMATION-STATE-MACHINE-008 (nueva), -001, -003, -005 (renombre del campo y citas).
- #7: business-partner-portal — procesos sin cambios; reglas sin cambios; CONTEXT.md ajustado.
- DoD #1: vitest automation+bridges+fixture+bpp 2768/2768. DoD #2: Prettier limpio en el diff (graphql.ts generado ya fallaba en main); hr:lint-barrels sale con código 2 solo por ficheros fuera del diff. DoD #4: PR #653.

---

created: 2026-11-06T07:35:00Z

---

PR mergeado: tarea completada.

---

created: 2026-11-06T22:22:00Z

---

Done escrito a mano revertido a In Progress: la rama task/T-367 existe pero GitHub no reporta su PR como mergeada (estado: sin PR).

---

created: 2026-11-06T22:56:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
