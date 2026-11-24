---
id: T-185
title: 'Maquetar los campos personalizados: grupos en pestaña, orden y clases'
status: Done
assignee: []
created_date: '2026-09-23 16:50'
updated_date: '2026-09-24 14:24'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:tools'
milestone: m-23
dependencies:
  - T-179
references:
  - T-184
  - 'https://github.com/avvale/aurora-catalyst/pull/293'
priority: medium
type: feature
ordinal: 61001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el administrador no controla dónde ni cómo se colocan los campos personalizados. Los campos de un grupo salen en orden indefinido, los grupos solo se ordenan por group.sort y siempre van debajo de los campos estáticos, y el ancho de cada campo es fijo por tipo.
Evidencia: custom-field-definition no tiene campo de orden y queryGetDefinitions no envía order (frontend/src/app/domains/admin/apps/tools/custom-field-definition/data-access/custom-field-catalog.tools-query.ts); el YAML de custom-field-group dice que un sort NULL usa orden alfabético o de creación, y el código usa sort ?? Infinity; el campo icon es un nombre de Lucide que nadie pinta y no hay cargador dinámico de iconos.
Hecho cuando: el administrador puede poner un grupo en su propia pestaña, ordenar los campos de un grupo, y ajustar el ancho y los márgenes con clases de Tailwind que sí se generan.

Decisiones del propietario (2026-09-23):
- custom-field-group.isTab (boolean, no nulo, por defecto false): el grupo va en su propia pestaña, con el label del grupo y el icono del grupo.
- custom-field-group.icon pasa a ser una URL (se amplía la longitud) y se pinta con img; se acepta que no herede el color del tema.
- custom-field-group.headerClasses (varchar, nulo): clases de la cabecera cuando el grupo no es pestaña.
- custom-field-definition.sort (entero, nulo): orden ascendente dentro del grupo; nulos al final y empate por rowId. Las pestañas-grupo se ordenan igual por group.sort.
- custom-field-definition.classes (varchar, nulo): se fusiona con hlm() sobre el ancho por defecto del tipo; ganan las clases del administrador solo donde chocan. Misma regla para headerClasses.
- Tailwind solo genera clases escritas en el código: lista segura con @source inline() en frontend/src/styles.css (col-span-1..12 en base, md: y lg:, más la escala de margin y padding), documentada como contrato. Diferencia consciente con widget.span del YAML.
- Formulario sin pestañas en el YAML: al llegar un grupo-pestaña, los campos estáticos van a una primera pestaña con el nombre singular del módulo (clave bc.módulo.ModuloPascal, la que ya usa la cabecera). Con pestañas en el YAML, las pestañas-grupo van después.
- Los grupos que no son pestaña van dentro de la primera pestaña, debajo de los campos estáticos.
- Una pestaña-grupo con errores muestra la marca ! como las pestañas del YAML.

Test command: pnpm cli:test

Files to touch:
- blueprint/tools/custom-field-group.aurora.yaml
- blueprint/tools/custom-field-definition.aurora.yaml
- backend/src/@app/tools/
- frontend/src/app/domains/admin/apps/tools/
- frontend/src/@aurora/components/custom-field-capture-form/
- frontend/src/styles.css
- packages/cli/src/templates/codegen/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Un grupo con isTab true se pinta como pestaña propia con el label del grupo y el icono por URL, y sus campos no aparecen fuera de ella
- [x] #2 En un formulario sin pestañas en el YAML, un grupo-pestaña crea una primera pestaña con el nombre singular del módulo que contiene los campos estáticos y los grupos que no son pestaña
- [x] #3 En un formulario con pestañas en el YAML, las pestañas-grupo van después de las del YAML y los grupos que no son pestaña van dentro de la primera pestaña
- [x] #4 Los campos de un grupo y las pestañas-grupo siguen sort ascendente, con los nulos al final y el empate resuelto por rowId
- [x] #5 classes y headerClasses se fusionan con hlm() sobre las clases por defecto, y un test demuestra que md:col-span-4 sustituye al ancho md por defecto sin perder col-span-12
- [x] #6 Las clases de la lista segura de styles.css se generan en el build aunque no aparezcan en el código, y la lista está documentada
- [x] #7 Una pestaña-grupo con un campo inválido muestra la marca de error
- [x] #8 El formulario generado por el CLI sigue pasando sus tests y cada cambio de plantilla queda cubierto por un test del generador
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
Evidencia de los criterios (rama task/T-185, 2026-09-24).
AC1 y AC2: comprobado en la app arrancada, fixture custom-field-parent: primera pestaña con el nombre singular del módulo, pestaña-grupo con icono img y sus campos solo en ella; tests del generador custom-field-layout-form.test.ts, rama sin pestañas YAML.
AC3: tests del generador, rama con pestañas YAML: triggers y paneles de pestaña-grupo después de los del YAML, grupos de sección en el primer panel.
AC4: custom-field-capture-layout.spec.ts, orden ascendente, nulos al final y empate por rowId con sort igual.
AC5: custom-field-capture-layout.spec.ts, md:col-span-4 da col-span-12 md:col-span-4; en la app mide 0,31 de la fila.
AC6: ng build con exit 0; lg:col-span-7, mt-28 y pb-28 no están en frontend/src y sí en el CSS emitido; contrato comentado en styles.css y en la skill catalyst-tools.
AC7: en la app, con el campo obligatorio vacío la pestaña-grupo muestra la marca y submit cambia a ella; test de customFieldGroupHasErrors.
AC8: pnpm cli:test con 3416 tests en verde; cada cambio de plantilla cubierto y probado con mutaciones.
Verificación: conformidad con la spec, judgment-day con dos jueces APROBADO, code-review high con sus hallazgos verificados corregidos.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #301
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-24 14:24
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
