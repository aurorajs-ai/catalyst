---
id: T-184
title: Migrar au-custom-field-capture-form a Signal Forms con applyEach
status: In Progress
assignee: []
created_date: '2026-09-23 10:33'
updated_date: '2026-09-23 10:52'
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
- [ ] #1 El componente construye su formulario con form() y applyEach sobre un Record keyed por definitionId, sin enumerar claves en el constructor
- [ ] #2 Las reglas por definicion (required, tipo, pertenencia de opcion) viven en el esquema de entrada y leen la definicion por ctx.key() desde el catalogo
- [ ] #3 El anfitrion consume UNA sola fuente de validez y de dirty; la puerta de Guardar deja de combinar dos origenes a mano
- [ ] #4 Un test demuestra que el conjunto de valores enviados al guardar es identico al actual en cuatro escenarios: sin cambios, cambio parcial, borrado con null y campo obligatorio sembrado
- [ ] #5 Las claves que llegan tarde y las que desaparecen se comportan como hoy: sin invalidez huerfana y sin campos fantasma
- [ ] #6 El JSDoc del componente explica el motivo real por el que antes no se uso Signal Forms (NG8118 al leer un input.required() en la inicializacion de campos) y por que applyEach lo esquiva
- [ ] #7 El formulario generado por el CLI sigue pasando sus tests y la plantilla no necesita cambios, o el cambio que necesite queda cubierto por un test del generador
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
