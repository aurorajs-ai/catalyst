---
id: T-283
title: >-
  Generar un editor de listas de textos libres para los arrays varchar con los
  widgets dialog-string-list e inline-string-list
status: Done
assignee: []
created_date: '2026-10-16 17:34'
updated_date: '2026-10-17 21:02'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:cli'
milestone: m-15
dependencies: []
references:
  - T-275
priority: high
type: feature
ordinal: 155001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el YAML declara arrays de varchar (16 propiedades en blueprint/) pero el formulario generado no los pinta (`packages/cli/src/generator/domain/property-filters.ts:600` solo admite arrays de enum). T-275 necesita editar `admittedValues` en tres formularios generados.
Evidencia: hay un control parecido en `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/ui/rules-engine-string-list-input.component.ts`, pero vive en automation y usa values/valuesChange. Precedente de forma: `color-picker` (componente @aurora con model, parcial `color-picker-field.eta`, valor en `WidgetType`, enum del JSON Schema). Diseño del propietario (Claude design): `design_handoff_string_list_field/` en la raíz del checkout principal (README, prototipo y 9 capturas). Consentimiento del propietario a la puerta de artefactos arquitectónicos en la sesión de T-275 (2026-10-16).
Hecho cuando: `widget.type: dialog-string-list` o `inline-string-list` sobre un array varchar genera el campo con el componente `au-string-list` de @aurora, que implementa el diseño del handoff en sus dos modos, y automation lo usa en lugar de su componente propio.
Fuera del monorepo: añadir los dos valores al enum de `widget.type` en `aurora-json-schema/aurora-2.0.json` (commit propio en ese repositorio).

Test command: pnpm --dir packages/cli test

Files to touch:
- packages/cli/src/
- packages/cli/test/
- frontend/src/@aurora/components/
- frontend/src/app/domains/admin/apps/automation/rules-engine-definition/ui/
- frontend/public/i18n/
- .claude/skills/catalyst-schema/front-presentation.md
- openspec/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Existe au-string-list en @aurora como FormValueControl<string[]> (model + disabled/readonly/invalid), con una entrada mode dialog|inline, stories y test; reproduce el handoff design_handoff_string_list_field/ en los dos modos
- [x] #2 El componente no llama a Transloco: recibe translations: Partial<StringListTexts> con valores por defecto en inglés y funciones para los textos con plural o valores; el validador opcional devuelve el mensaje ya traducido por el consumidor
- [x] #3 En modo dialog, si ya hay otro diálogo abierto, un clic fuera cierra solo la lista y no el diálogo de abajo, gracias al parche de @spartan-ng/brain en patches/ (que el packager lleva a las aplicaciones generadas), con un test de comportamiento
- [x] #4 widget.type dialog-string-list e inline-string-list sobre type array con arrayOptions.type varchar generan el campo, con los textos del grupo raíz StringList.* (precedente PdfViewer.*) pasados por translations; sobre cualquier otro tipo la generación falla antes de escribir ficheros, con tests del generador
- [x] #5 La tabla de widgets de catalyst-schema documenta cuándo usar cada widget string-list frente a un select (opciones dadas), y la spec frontend-module-generator recoge los escenarios
- [x] #6 El enum de widget.type de aurora-json-schema incluye dialog-string-list e inline-string-list
- [x] #7 El componente de automation (rules-engine-string-list-input) desaparece: el editor de definiciones (valores permitidos) y la celda (listas de emails, con la validación de email como validator) usan au-string-list, con sus tests adaptados y en verde
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Decisiones del propietario (sesión de T-275, 2026-10-16):
- Nombres: widgets `dialog-string-list` e `inline-string-list` (variante delante, como `async-search-select`); componente `au-string-list`, el mismo selector del handoff. Se descartó «list-manager» por confundirse con `grid-elements-manager`.
- Los dos widgets usan el mismo componente con una entrada `mode`; sin clave `widget.mode` en el YAML.
- Textos: patrón 1 (el consumidor pasa los textos). Entrada `translations` con funciones para plurales e interpolación; sin Transloco en el componente y sin InjectionToken. El idioma cambia en caliente (`site-header.ts:303`), y el patrón 1 lo sigue sin código extra.
- Iconos: Lucide vía `@ng-icons/lucide`, como el resto de Aurora.

Adaptaciones medidas del handoff a Aurora:
- Signal Forms (`[formField]`, FormValueControl como `color-picker`), no ControlValueAccessor.
- La variante `success` de `hlmBadge` que cita el handoff no existe (`frontend/libs/ui/badge/src/lib/hlm-badge.ts`).
- Disponibles sin instalar: hlmKbd, hlmInputGroup, hlmTextarea, hlmDialog, @angular/cdk 22.2 (cdkDropList en uso), --font-mono.

Pendiente de medir en la exploración:
- Diálogo dentro de diálogo: los formularios de perfil de T-275 son embeds en diálogo y el propietario prefiere `dialog-string-list`. Comprobar con una story que Escape cierra solo el de arriba, que el foco vuelve al disparador y que un clic fuera no cierra el de abajo.
- Si la plantilla de Angular admite funciones flecha para construir `translations`; si no, el formulario generado crea el objeto en la clase.
- El handoff está sin versionar en el checkout principal: moverlo a la rama de T-283.

2026-10-16 — Alcance acordado con el propietario: los dos modos y los dos widgets quedan hechos. Fuera de alcance, para evaluar después: la migración de automation a au-string-list (su componente propio se queda) y el uso en otros campos varchar[]. Medido (brain-dialog.mjs:277-284): con dos hlm-dialog apilados, un clic en el fondo del de arriba cierra los dos, porque _isNested solo reconoce posiciones conectadas; de ahí el criterio #3. Escape, foco y aria-hidden funcionan bien apilados. Las plantillas de Angular 22.2 admiten funciones flecha de una expresión (compiler.mjs:18289). Storybook no está instalado: la prueba en navegador va en una página real.

2026-10-16 — El propietario incluye la migración de automation en T-283 (criterio #7). Los dos usos están en rules-engine-definition-detail.page.ts, sin diálogo ni popover alrededor: rules-engine-definition-editor.component.ts:364 (valores permitidos) y rules-engine-definition-cell.component.ts:165 (EMAIL_LIST, validateEmail).

2026-10-16 — Modo en automation: dialog en los dos usos (valores permitidos de una columna y celda EMAIL_LIST de la tabla de decisión), decisión del propietario. Inline haría crecer las filas de la tabla hasta 320 px.

2026-10-17 — Evidencia de los criterios:
- #1: frontend/src/@aurora/components/string-list/ (componente, logic, texts, stories y specs); modos dialog e inline comprobados en el navegador (grupo 8).
- #2: string-list.texts.ts (Partial<StringListTexts>, inglés por defecto, funciones para plurales); el componente no importa Transloco.
- #3: patches/@spartan-ng__brain@1.5.0.patch + patches/README.md; el packager copia patches/** (monorepo.mjs, con test); test de comportamiento en string-list.component.spec.ts; incidencia upstream spartan-ng/spartan#1812 y PR con el arreglo spartan-ng/spartan#1813.
- #4: string-list-field.eta; tests string-list-widget.test.ts y front-handler-string-list-validation.test.ts; claves StringList.* en public/i18n.
- #5: .claude/skills/catalyst-schema/front-presentation.md; spec delta frontend-module-generator.
- #6: avvale/aurora-json-schema#10, fusionada el 2026-10-17.
- #7: rules-engine-string-list-input borrado; editor y celda usan au-string-list; 283 tests de string-list y automation en verde.

## Registro de ejecución

- **Modo:** supervisada — tier complex con parche de dependencia y cambios en la plantilla del generador
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day, code-review
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #461
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-16 21:29
---
2026-10-16 — Criterios reescritos con el propietario (pasando por To Do): sale la migración de automation y entra la protección del cierre doble de diálogos apilados.
---

created: 2026-10-16 21:31
---
2026-10-16 — Vuelve a entrar la migración de automation por decisión del propietario (pasando por To Do). Se añade frontend/src/app/domains/admin/apps/automation/rules-engine-definition/ui/ a Files to touch.
---

created: 2026-10-16 21:49
---
2026-10-16 — CA4 reescrito con el propietario (pasando por To Do): las claves van en el grupo raíz StringList.*, como PdfViewer.*; Aurora.NoResults no existe (la clave real es NoResults en la raíz).
---

created: 2026-10-17 07:01
---
2026-10-17: criterio 3 actualizado por decisión del propietario. La prueba en el navegador real mostró que abrir el diálogo apilado sin fondo no basta: un clic fuera cerraba los dos diálogos, porque Brain (1.5.0 y 1.8.0) no reconoce un diálogo centrado como anidado. El propietario eligió corregirlo en el origen con un parche de @spartan-ng/brain (pnpm patch, carpeta patches/), con consentimiento explícito de la puerta de artefactos.
---

created: 2026-10-17 21:02
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
