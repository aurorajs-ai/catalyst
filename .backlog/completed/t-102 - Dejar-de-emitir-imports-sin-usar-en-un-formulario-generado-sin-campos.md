---
id: T-102
title: Dejar de emitir imports sin usar en un formulario generado sin campos
status: Done
assignee: []
created_date: '2026-09-15 23:44'
updated_date: '2026-09-16 10:28'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:cli'
dependencies: []
references:
  - T-90
priority: low
type: bug
ordinal: 250
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: un formulario generado que no pinta ningún campo declara igualmente FormField y ValidationMessagePipe en `imports`. Angular avisa con NG8113 en cada build, y el ruido tapa avisos que sí importan.

Evidencia: BillingRunFormComponent, generado desde blueprint/biller/billing-run.aurora.yaml, pinta un `<form>` vacío porque ninguna propiedad del YAML declara maquetado de formulario. `pnpm dev` emite dos NG8113 por ese fichero en cada build. En la plantilla `__module_name__-form.component.ts.eta` el gate ya existe para uno de los tres imports: HlmFieldImports está condicionado a `hasAnyRenderedField` (línea 292), FormField se añade siempre (línea 288) y ValidationMessagePipe depende de `hasNonBooleanField` (línea 291), que salió verdadero con cero campos pintados. Esa asimetría entre las dos banderas es el defecto. Medido: 1 de 56 componentes de formulario generados tiene el `<form>` vacío.

Hecho cuando: un formulario generado sin campos pintados no declara ningún import que no use, y un test del generador lo impide en el futuro.

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta
- packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form-embed.component.ts.eta
- packages/cli/test/codegen/frontend/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Un formulario generado cuyo <form> queda sin campos pintados no declara FormField ni ValidationMessagePipe en imports
- [x] #2 Un test del generador en packages/cli/test/codegen/frontend falla si esos imports vuelven a emitirse en ese caso
- [x] #3 Los formularios que si pintan campos siguen declarando exactamente los imports que usan, sin regresion en las suites existentes
- [x] #4 La variante embed del mismo formulario se comprueba y se corrige si tiene el mismo defecto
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
## Evidencia de los criterios de aceptación

- **AC1** — `packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta:204/303` (FormField), `:228/305` (ValidationMessagePipe) y `:279/306` (HlmFieldImports) se deciden sobre `emittedFormFields`, no sobre el conjunto ancho anterior. Mismo cambio en el embed, líneas `:209/290`, `:222/292` y `:266/293`. Con cero campos emitidos no se declara ninguno de los tres.
- **AC2** — `packages/cli/test/codegen/frontend/form-no-emitting-fields-imports.test.ts`, casos (b) y (c) para las dos plantillas. Medido en rojo contra las plantillas previas al arreglo: 4 fallos; en verde tras el arreglo: 8 passing.
- **AC3** — caso (d) del mismo fichero fija la dirección positiva (`o-auth/scope` y `iam/role` conservan los tres imports). `pnpm cli:test` completo: **2898 passing, 0 failing, exit 0**, ESLint 0 errores.
- **AC4** — la variante embed tenía el mismo defecto y se corrigió igual; queda cubierta por el segundo `describe` de `form-no-emitting-fields-imports.test.ts` y por `relational-only-form-imports.test.ts`.

## Alcance añadido sobre lo pedido

La causa real no era la asimetría entre dos banderas que describía la tarea. `renderedFields` no estaba vacío: contenía `stages` (`type: relationship`, sin widget), que pasaba los filtros del componente pero no tiene rama en `dispatchField`. El arreglo unifica el predicado (`isFormFieldRenderable`, en `packages/cli/src/generator/domain/property-filters.ts`), consultado por `form-body.eta` y por las dos plantillas de componente.

Dos consecuencias medidas:

1. **Puerta inversa cerrada.** Toda partial de campo emite `<hlm-field>`, y todas menos `boolean-field.eta` usan `| validationMessage`. Las puertas miraban solo campos escalares, así que un formulario solo-relacional quedaba sin esos imports y no compilaba. Latente: 0 de 93 agregados de `blueprint/` lo alcanzan hoy, ni con la puerta vieja ni con la nueva. Cubierto por `relational-only-form-imports.test.ts` y por el caso boolean-only de `validation-message-pipe-import.test.ts`.
2. **Reparto de columnas.** Una propiedad que no pinta nada ya no consume celda en el acumulado SPEC-14. Medido sobre los 93 YAML: 32 agregados tienen alguna, 31 junto a campos reales, así que sus clases `col-span-*` cambian en la próxima regeneración. Es el mismo defecto que el código ya arreglaba solo para los arrays. Decisión del propietario del tablero: aceptar el cambio y regenerar en una tarea aparte. Cubierto por `phantom-array-field-layout.test.ts`, ampliado a los casos `jsonb` y many-to-many.

## Registro de ejecución

- **Modo:** supervisada — el intento headless previo murió por límite de sesión, y el arreglo exigió una decisión de alcance que solo el propietario del tablero podía tomar
- **Resultado del intento 1:** reintento
- **Rondas de corrección:** 2 — revisor: judgment-day + code-review
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** cuota
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-102/intento-1 | PR #232
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-16 00:08
---
unnamed-failure
Rama: task/T-102
Log: .backlog/.dispatch/T-102/intento-1/run.log
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---

created: 2026-09-16 10:28
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
