---
id: T-184
title: Migrar au-custom-field-capture-form a Signal Forms con applyEach
status: Done
assignee: []
created_date: '2026-09-23 10:33'
updated_date: '2026-09-23 16:38'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:tools'
milestone: m-23
dependencies: []
references:
  - >-
    frontend/src/@aurora/components/custom-field-capture-form/custom-field-capture-form.component.ts
  - >-
    frontend/src/@aurora/components/custom-field-capture-form/lib/validate-custom-field-capture-value.ts
  - packages/cli/src/templates/codegen/partials/form/view-frame.eta
priority: medium
type: enhancement
ordinal: 60001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la captura de campos personalizados mantiene un segundo sistema de validacion a mano (senales planas mas isCustomFieldValueMissing e isOptionMember), mientras el canon del proyecto es Signal Forms. La validez queda repartida entre el signalForm del formulario anfitrion y el valid() del componente, y el anfitrion los combina a mano.

Incidente que ya costo: en la ronda 2 del judgment-day de T-163, un juez encontro que el fieldset deshabilitado al traducir impedia corregir un obligatorio mientras la puerta de Guardar seguia leyendo customFieldsValid(). El usuario quedaba bloqueado sin salida. Con una sola fuente de validez ese defecto es imposible.

Evidencia medida el 2026-09-23 (ng test, specs borrados despues):
- applyEach tiene una sobrecarga para objetos que aplica el esquema a cada entrada, sin enumerar nombres. Las claves que llegan tarde generan campo, las que desaparecen no dejan invalidez huerfana, y el esquema de entrada recibe ChildFieldContext con key, asi que la regla puede depender de la clave y de una senal externa y recalcula sin recrear el formulario.
- Declarar un campo para una clave inexistente NO falla. El bloqueo real es NG8118 en compilacion al leer un input.required() en la inicializacion de campos, que es lo que haria falta para enumerar los definitionId. El JSDoc del componente cita un motivo incorrecto y hay que corregirlo.
- Un Record transporta string, number, boolean, Date y string[]. errors() da los errores por campo.

Riesgo principal, y es el que manda: submissionValues() hoy compara contra la semilla con una funcion propia y envia solo lo cambiado. Con Signal Forms pasaria a derivarse de dirty y touched, y esa equivalencia NO esta probada. Importa porque un valor enviado como null BORRA la fila en el backend: si la nueva derivacion envia de mas o de menos, se pierden o se resucitan valores sin que ningun test actual lo note.

Fricciones conocidas: la entrada es unknown, asi que cada validador acotado (minLength, min, max, pattern) exige un casteo a SchemaPath; la pertenencia de opcion no tiene validador integrado y sigue siendo un validate() propio; form() debe correr en contexto de inyeccion.

Coordinacion: T-179 (tipo ENCRYPTED en campos personalizados) toca el mismo componente. Conviene decidir el orden antes de arrancar cualquiera de las dos.

Hecho cuando: el componente usa Signal Forms con applyEach, expone una sola fuente de validez al anfitrion, y existe prueba de que el conjunto de valores enviados al guardar es identico al actual en los casos con semilla, sin cambios, con cambios parciales y con borrado por null.

Modo framework: el componente vive en frontend/src/@aurora.

Test command: pnpm --filter aurora-front test -- src/@aurora/components/custom-field-capture-form
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El componente construye su formulario con form() y applyEach sobre un Record keyed por definitionId, sin enumerar claves en el constructor
- [x] #2 Las reglas por definicion (required, tipo, pertenencia de opcion) viven en el esquema de entrada y leen la definicion por ctx.key() desde el catalogo
- [x] #3 El anfitrion consume UNA sola fuente de validez y de dirty; la puerta de Guardar deja de combinar dos origenes a mano
- [x] #4 Un test demuestra que el conjunto de valores enviados al guardar es identico al actual en cuatro escenarios: sin cambios, cambio parcial, borrado con null y campo obligatorio sembrado
- [x] #5 Las claves que llegan tarde y las que desaparecen se comportan como hoy: sin invalidez huerfana y sin campos fantasma
- [x] #6 El JSDoc del componente explica el motivo real por el que antes no se uso Signal Forms (NG8118 al leer un input.required() en la inicializacion de campos) y por que applyEach lo esquiva
- [x] #7 El formulario generado por el CLI sigue pasando sus tests y la plantilla no necesita cambios, o el cambio que necesite queda cubierto por un test del generador
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia de los criterios de aceptación (rama task/T-184, cambio OpenSpec migrate-custom-field-capture-to-signal-forms):
- AC1: el anfitrión generado construye form() con applyEach(path.customFieldValues, customFieldCaptureEntrySchema(...)) sobre un Record sin enumerar claves (plantilla __module_name__-form.component.ts.eta, fixture custom-field-parent-form.component.ts:214). Test: custom-field-value-form.test.ts 'declares customFieldValues on the model and applies ONE applyEach schema'.
- AC2: lib/custom-field-capture-entry-schema.ts lee la definición por ctx.key() desde una señal del catálogo; required propio sobre isCustomFieldValueMissing (el required() de Angular trata false como vacío). Test: custom-field-capture-entry-schema.spec.ts (8 casos, incluido el cambio de catálogo sin recrear el formulario).
- AC3: la puerta de Guardar de view-frame, view-frame-tabbed y los 3 botones de dialog-frame es la misma que sin campos personalizados; desaparecen customFieldsValid, customFieldsDirty y viewChild. Tests del generador sobre las 3 plantillas.
- AC4: la tabla build-custom-field-submission.fixtures.ts (7 casos) pasó contra submissionValues() previo en e7d37d07c (42 tests verdes, reejecutado en un worktree temporal) y pasa contra buildCustomFieldSubmission; la tabla no cambió salvo formato.
- AC5: lib/merge-custom-field-capture-model.ts + linkedSignal({source, computation}); spec nuevo custom-field-parent-form.component.spec.ts ejecuta el anfitrión generado real: catálogo tardío conserva lo escrito, clave tardía con valor guardado no se envía, initial nuevo resiembra. Prueba por mutación: invertir la guarda pone en rojo (a) y (c). Comprobado también en la app (6.3b).
- AC6: JSDoc de custom-field-capture-form.component.ts cita NG8118 y por qué applyEach lo evita.
- AC7: pnpm cli:test 3310 passing, 0 failing; ramas de i18n embebido y createOnly cubiertas con typecheck de ts.Program.
Verificación: conformidad con la spec en contexto limpio, judgment-day con dos jueces más rejuicio (APPROVED), /code-review high con 4 hallazgos verificados y corregidos, rejuicio limpio. Tests: frontend 48/48, CLI 3310. El <fieldset [disabled]> se retiró tras medir en la app que disabled() basta para los 5 tipos de control.
Datos de prueba en la base de desarrollo compartida (prefijo T184, pendientes de borrar): grupo dfba8255-5b00-473d-b467-ebb65740beec, 5 definiciones, 4 opciones, padre 99fc3fbd-9e12-47fb-9919-93cc89132adc, hijo 4c56be49-31c4-4cdb-bd4f-dab4269e0d0a.

PR abierto: https://github.com/avvale/aurora-catalyst/pull/293

## Registro de ejecución

- **Modo:** supervisada — etiqueta mode:supervised; tier:complex con diseño abierto y prueba visual en la app
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day, code-review
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 3 — tipo: otra (login en el navegador, permisos fixture.* en el rol, fusión del PR)
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #293
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-23 16:38
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
