---
id: T-114
title: Medir si toWireDateTime también sobra
status: Done
assignee: []
created_date: '2026-09-17 12:19'
updated_date: '2026-09-18 08:02'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'bc:cli'
  - 'mode:supervised'
milestone: m-10
dependencies:
  - T-110
  - T-108
references:
  - T-110
  - 'https://github.com/avvale/aurora-catalyst/pull/242'
  - 'https://github.com/avvale/aurora-catalyst/pull/244'
  - 'https://github.com/avvale/aurora-catalyst/pull/258'
priority: low
type: chore
ordinal: 103500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: `toWireDateTime` sobrevivió a T-110 porque una propiedad `dateTime` llega al navegador como texto crudo de Postgres (`2026-08-30 22:00:00+00`). Pero que llegue así no prueba que el helper haga falta. Nadie ha medido qué se rompe sin él, y el árbol conserva código cuya razón de ser no está probada — justo lo que T-110 venía a corregir.

Evidencia: tres eslabones medidos en T-110 (PR #242) apuntan a que puede ser prescindible. El `valueAsDate` del picker hace `new Date(iso)` y parsea las dos formas (`frontend/src/@aurora/components/datetime-picker/datetime-picker.component.ts:111`, con su JSDoc en :104-109). Su `commit()` reescribe el modelo con `local.toISOString()` en cuanto el usuario toca el control (:207). Y al persistir, `DateTimeTypeHandler.sanitize()` hace `new Date(value).toISOString()` en el servidor, cableado por `@ApplySchema` en todos los handlers generados de create y update (`packages/core-back/src/modules/type-handlers/handlers/datetime.type-handler.ts:37-47`). Leer código no basta para cerrarlo: hay que ejecutar el escenario.

Hecho cuando: una medición ejecutada en el navegador decide si el helper se retira o se conserva, y el árbol queda coherente con esa decisión.

Test command: pnpm cli:test

Files to touch:
- frontend/src/@aurora/lib/to-wire-date.ts
- packages/cli/src/templates/codegen/frontend/module/__module_name__/features/
- packages/cli/src/templates/frontend/application/src/@aurora/lib/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Una medición EJECUTADA en el navegador, no una lectura de código, decide si toWireDateTime hace falta: se edita un campo dateTime en un formulario real sin el helper y se registra qué valor se persiste, en los dos caminos (el usuario toca el control y el usuario no lo toca)
- [x] #2 Si la medición dice que sobra, se retira de la librería, de las dos plantillas .eta y de los formularios vivos, y el gemelo del scaffold se regenera con el packager
- [ ] #3 Si la medición dice que hace falta, el comentario del helper cita esa medición concreta y no una deducción sobre lo que exige el backend
- [x] #4 pnpm cli:test y la compilación del frontend pasan
- [x] #5 Si toWireDateTime se retira, la fila Form model seed de la tabla How a date value travels en .claude/skills/catalyst-schema/types-reference.md se actualiza en el mismo cambio, y el espejo del scaffold se regenera al final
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
Medición ejecutada en el navegador el 2026-09-17, en la rama task/T-114. Entorno: backend en localhost:9080, frontend en localhost:4200, Postgres aurora-catalyst-dev del contenedor aurora-prostgres, Chrome 153 por CDP con zona Europe/Madrid (confirmada por la cabecera x-timezone de las peticiones).

Método. Quité toWireDateTime de un formulario vivo antes de medir: frontend/src/app/domains/admin/apps/o-auth/authorization-code/features/authorization-code-form.component.ts, cuya semilla pasó a expiresAt: init?.expiresAt ?? null, sin el import. Elegí ese módulo porque es la única pantalla alcanzable que junta un control dateTime editable (au-datetime-picker sobre expiresAt) con detailMode dialog. Descarté tools/migration: su pantalla de detalle es de solo lectura, así que su formulario no es alcanzable desde la interfaz.

Sonda: fila o_auth_authorization_code con id fa2b3b2b-8638-45f6-9699-9671e8bf3779 y expires_at igual a 2026-08-19 22:22:57.995+00. Elegí ese instante a propósito: en Madrid es el 2026-08-20 a las 00:22:57, así que un desplazamiento de la zona del navegador o del servidor cambiaría el día del calendario y no podría confundirse con un redondeo. Restauré expires_at y code_challenge a sus valores originales al terminar.

Resultado 1, presentación sin el helper. Al abrir el diálogo de edición el picker pintó la fecha como 20-08-2026 y la hora como 00:22:57, la hora local correcta del instante almacenado, directamente desde el texto crudo del driver. Volvió a pintarlo bien en una segunda apertura, después del viaje de ida y vuelta, así que no acumula deriva.

Resultado 2, el usuario NO toca el control. Edité solo codeChallenge, con el marcador PROBE-T114-PATH-B, y guardé. El cuerpo capturado de la mutación OAuthUpdateAuthorizationCodeById llevaba la semilla literal: expiresAt igual a la cadena 2026-08-19 22:22:57.995+00. Postgres quedó con 2026-08-19 22:22:57.995+00 y la comparación con ese valor casteado a timestamptz dio verdadero. El instante sobrevivió al milisegundo. La escritura se ejecutó de verdad: code_challenge se leyó de vuelta como PROBE-T114-PATH-B.

Resultado 3, el usuario SÍ toca el control. Puse la hora en 00:22:58, lo que habilitó el botón Guardar y prueba que el commit del picker había reescrito el modelo. El cuerpo capturado llevaba la forma canónica del picker: expiresAt igual a 2026-08-19T22:22:58.000Z. Postgres quedó con 2026-08-19 22:22:58+00, el instante exacto que eligió el usuario.

Veredicto: toWireDateTime sobra. Los dos consumidores del modelo del formulario parsean bien el texto crudo del driver por su cuenta, porque ese texto siempre lleva su desplazamiento explícito. El picker con new Date(iso) en datetime-picker.component.ts:111, y el servidor con new Date(value).toISOString() en DateTimeTypeHandler.sanitize, cableado por ApplySchema en todos los handlers generados de create y update. El helper solo reformatea un valor que nadie necesita reformateado.

Límites de la medición, declarados y no disimulados. No medí el formulario embed por separado: comparte los tres eslabones exactos, así que la conclusión se traslada por mecanismo, no por medición propia. No ejercité la diferencia de comportamiento entre el helper y el operador para una cadena vacía, porque una columna timestamptz leída por GraphQL devuelve o una cadena de timestamp o null, nunca una cadena vacía. T-119 arregla sanitize para cadenas SIN zona, y ninguna de las dos formas medidas aquí carece de zona, así que ni apoya ni amenaza este veredicto.

Evidencia de los criterios de aceptacion.

AC1, marcado. La medicion esta descrita arriba y tambien en el design.md del cambio, seccion The measurement. Los dos caminos ejecutados en el navegador, con el cuerpo de la mutacion capturado y el valor persistido leido de Postgres en cada uno.

AC2, marcado. grep de toWireDateTime da cero en las dos plantillas .eta y cero llamadas vivas en frontend/src. La libreria ya no tiene to-wire-date.ts ni su spec, y el export salio del barrel. Los 15 componentes vivos alineados. El espejo del packager regenerado con los tres puntos de entrada que cubren las rutas afectadas, y la puerta de deriva del CI sale vacia.

AC3, SIN marcar a proposito. Es la rama contraria del AC2: pedia que, si la medicion decia que el helper hace falta, su comentario citara esa medicion. La medicion dijo lo contrario, asi que el helper no existe y no hay comentario que escribir. Los dos criterios son excluyentes y el cumplido es el AC2. No es un olvido.

AC4, marcado. pnpm cli:test 2941 pasando exit 0; pnpm front:test 1953 en 171 ficheros exit 0; pnpm front:build exit 0 con bundle completo. Las tres medidas sobre el arbol final, despues de las dos rondas de arreglos.

AC5, marcado. La fila Form model seed de la tabla How a date value travels lee init?.x ?? null en los tres tipos de fecha, y el espejo del scaffold es identico a la fuente.

Definition of Done. DoD1 cumplido con el comando declarado en la tarea. DoD2 cumplido sobre el diff: prettier pasa en los ficheros del cambio y el hook de pre-commit de barrels sale limpio sobre lo staged. Dos incumplimientos preexistentes que NO son de esta tarea y quedan como estaban: prettier falla en 9 componentes de formulario que este cambio no toca, y pnpm hr:lint-barrels sobre el repositorio entero sale con codigo 2 y 61 avisos, ninguno en un fichero de este cambio. DoD3 es este bloque. DoD4 al abrir la PR.

Puertas de verificacion. Conformidad con la especificacion en contexto fresco: CONFORMANT, sin requisitos parciales ni ausentes. judgment-day con dos jueces ciegos: cuatro hallazgos, los cuatro verificados por mi contra el codigo y arreglados, re-juicio acotado con los cuatro RESUELTOS, veredicto APPROVED. code-review high: ningun defecto de correccion en el cambio de comportamiento, tres hallazgos sobre la guarda, dos arreglados y uno declinado con motivo. La puerta de seguridad no dispara: el diff no toca autenticacion, autorizacion, secretos, endpoints nuevos, subidas de fichero, consultas crudas ni manejo de tokens o sesiones.

## Registro de ejecucion

- **Modo:** supervisada — la tarea edita `.claude/skills/catalyst-schema/types-reference.md`, ruta que el carril frontier no puede tocar, y `packages/cli/` es Framework mode
- **Resultado del intento 1:** Done
- **Rondas de correccion:** 2 — revisor: judgment-day (4 hallazgos), code-review (3 hallazgos)
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 3 — tipo: otra (modo de ejecucion SDD, y dos decisiones de alcance en las puertas de revision)
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** 8h 31m (In Progress 2026-09-17 23:29 → merge 2026-09-18 08:00); nunca estuvo en Queued, asi que el tramo medido no es Queued → Done
- **Fuente:** PR #258 (sin directorio de intento: nunca se despacho)

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #258
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-18 08:02
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
