---
id: T-108
title: Unificar tabMeta con el predicado de emisión y honrar la dimensión de pestañas
status: Done
assignee: []
created_date: '2026-09-16 10:38'
updated_date: '2026-09-17 23:20'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:cli'
  - 'mode:supervised'
milestone: m-11
dependencies:
  - T-106
  - T-109
references:
  - T-102
priority: low
type: enhancement
ordinal: 92750
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: en un formulario con pestañas, dos decisiones siguen sin usar el predicado único que T-102 introdujo. Una pestaña puede marcar error por un control que el usuario no ve, y un campo que no se pinta puede reactivar imports.

Evidencia: `tabMeta.fieldNames` mantiene su propia cadena de filtros en las dos plantillas — `__module_name__-form.component.ts.eta:41-47` y `__module_name__-form-embed.component.ts.eta:66-71`, que además omite el filtro de `grid-select-multiple-elements` que sí tiene la otra. Ninguna de las dos pregunta por una rama de renderizado, así que una propiedad `jsonb` con `widget.tab` alimenta `<tab>HasErrors()` y `findFirstTabWithErrors()`. Por otro lado, `emittedFormFields` se calcula sobre todos los campos, sin filtrar por pestaña, mientras que `form-body.eta` en el camino con pestañas solo emite los que declaran `widget.tab`: un campo sin pestaña no se pinta y sin embargo cuenta para las puertas de imports. Ambos son anteriores a T-102 y se dejaron fuera a propósito.

Hecho cuando: las dos decisiones consultan el mismo predicado que el cuerpo del formulario, y un test del generador cubre el camino con pestañas.

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta
- packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form-embed.component.ts.eta
- packages/cli/src/generator/domain/property-filters.ts
- packages/cli/test/codegen/frontend/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 tabMeta.fieldNames solo nombra campos que el cuerpo del formulario emite, en las dos plantillas
- [x] #2 La plantilla embed aplica los mismos filtros que la normal, sin omitir ninguno
- [x] #3 En un formulario con pestanas, un campo sin widget.tab no activa ninguna puerta de imports
- [x] #4 Un test del generador cubre el camino con pestanas y falla si cualquiera de las tres cosas se rompe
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

- **AC1** — `tabMeta.fieldNames` sale ahora de `getEmittedFormFieldsForTab` (`packages/cli/src/generator/domain/property-filters.ts:655`), que filtra por `isFormFieldRenderable`, el mismo predicado que despacha `partials/form/form-body.eta:43-45`. Consumido en `__module_name__-form.component.ts.eta:45` y `__module_name__-form-embed.component.ts.eta:70`. Test: `form-tab-emission-parity.test.ts`, casos del campo `jsonb` y de la lista de nombres por pestaña, sobre las dos plantillas.
- **AC2** — Las dos plantillas consultan la misma función, así que el filtro de `grid-select-multiple-elements` que la variante embed omitía lo hereda ahora de `isFormFieldRenderable`. Test: el caso `permissionIds` corre sobre las dos plantillas y solo discriminaba en la embed antes del cambio.
- **AC3** — `emittedFormFields` sale de `getEmittedFormFields(moduleName, props, useFormTabs)` (`property-filters.ts:630`), raíz de todas las puertas de imports. `scalarArrayRelFields` pasa a basarse en ese conjunto, porque sus banderas se suman con OR a las puertas de la familia search-select. Tests: ausencia de `HlmSwitchImports` para un booleano sin pestaña, y ausencia de `SearchSelect` y del input de `categoryOptions` para un array escalar sin pestaña.
- **AC4** — `packages/cli/test/codegen/frontend/form-tab-emission-parity.test.ts` con el fixture `iam/tab-scoped-emission`. Rojo verificado de forma independiente por el orquestador invirtiendo la base de `scalarArrayRelFields` en la plantilla embed, y por el agente en la normal. Suite completa del CLI: 2939 pasan. Compilación `tsc -b`: salida 0.

## Defectos que encontró la puerta de verificación, y su arreglo

La revisión en contexto fresco encontró dos regresiones que el propio cambio introducía, las dos verificadas contra el código antes de tocar nada.

1. BLOCKER. `partials/form/view-frame-tabbed.eta` calculaba su conjunto de relaciones sin la dimensión de pestañas y enlazaba un input de opciones que el formulario ya no declaraba. Un módulo con pestañas y un campo relacional sin `widget.tab` generaba una aplicación que no compila, error NG8002. Arreglo: el armazón consulta `getEmittedFormFields` con `useFormTabs` en `true`; `view-frame.eta` enruta por la misma función con `false`, de modo que los dos armazones ya no pueden separarse.
2. CRITICAL. La puerta del import de `toWireDateTime` colgaba del conjunto pintado, mientras que el inicializador del modelo emite la llamada desde `formGroupFields`, que no tiene dimensión de pestañas. Un `dateTime` sin `widget.tab` producía una llamada sin su import. Arreglo: la puerta cuelga de `emittedFields`, el conjunto del que sale el modelo. `DateTimePicker` sigue colgando del conjunto pintado, que es lo correcto para una directiva de plantilla.

Causa raíz común: `emittedFormFields` servía a dos propósitos. Uno es qué pinta el cuerpo del formulario, donde la dimensión de pestañas es correcta y es lo que pide el AC3. El otro es qué símbolos consumen el cuerpo de la clase y el armazón padre, donde es errónea.

Las dos pruebas nuevas están escritas como invariantes con testigo: todo enlace de opciones del armazón tiene su input en el formulario, y toda llamada a `toWireDateTime` implica su import.

El re-juicio acotado dio las dos entradas resueltas y confirmó de forma independiente que el barrido de la misma clase de defecto no encuentra una segunda fuga.

## Cambio en un fichero fuera del encargo

`packages/cli/test/codegen/frontend/view-frame-rel-meta-parity.test.ts` comparaba el armazón con pestañas contra un esquema sin ninguna pestaña, combinación que el generador nunca produce. El arreglo la puso roja por esa premisa falsa. El test se reconcilió dando al lado con pestañas un esquema con pestañas. El oráculo sigue siendo `isFormFieldRenderable`, todas las aserciones originales sobreviven, y hay una cuarta nueva. Verificado por el juez de forma independiente.

## Aviso teórico no arreglado

Un `dateTime` marcado `isI18n: true` en un módulo con i18n embebida se inicializa por otra rama, sin normalizador, así que emitiría el import sin llamada. Es un import de más, no una compilación rota, y la misma imprecisión ya existía antes del cambio en su variante pintada. No se toca: no hay incidente que lo reclame.

## Registro de ejecución

- **Modo:** supervisada — mode:supervised, `packages/cli` no es despachable y el usuario la abrió en sesión interactiva
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: code-review y judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #252
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-17 23:20
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
