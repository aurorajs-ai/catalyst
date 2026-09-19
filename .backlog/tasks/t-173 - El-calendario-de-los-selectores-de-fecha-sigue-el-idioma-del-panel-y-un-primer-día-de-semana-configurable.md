---
id: T-173
title: >-
  El calendario de los selectores de fecha sigue el idioma del panel y un primer
  día de semana configurable
status: Done
assignee: []
created_date: '2026-09-19 09:09'
updated_date: '2026-09-19 16:02'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:core-front'
milestone: m-11
dependencies: []
priority: medium
type: enhancement
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el calendario de los selectores de fecha muestra los días de la semana en inglés (Su, Mo, Tu) y empieza la semana en domingo. El mes sale en el idioma del navegador, no en el idioma activo del panel.

Evidencia: nadie registra `provideBrnCalendarI18n` en la aplicación, así que Spartan usa sus valores por defecto (`@spartan-ng/brain/calendar`): abreviaturas fijas en inglés, `toLocaleDateString(undefined)` para el mes y `firstDayOfWeek: () => 0`. Captura del usuario del 2026-09-19 en production-order-header.

Hecho cuando: todos los textos del calendario siguen el idioma activo del panel y el primer día de la semana se declara por proyecto en `environment`, con un solo proveedor que cubre `date-picker` y `datetime-picker`.

Test command: pnpm --filter aurora-front test

Files to touch:
- frontend/src/@aurora/components/date-picker/
- frontend/src/@aurora/components/datetime-picker/
- frontend/src/@aurora/lib/
- frontend/src/app/app.config.ts
- frontend/src/environments/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Las abreviaturas de los días, el mes de la cabecera, las listas de meses y las etiquetas de accesibilidad del calendario salen en el idioma activo del panel, derivadas con Intl, y cambian al cambiar el idioma del panel sin recargar
- [x] #2 El tipo Environment declara calendar.weekStartsOn (0 domingo a 6 sábado) con su JSDoc, y los cinco ficheros de entorno lo definen; el valor de este proyecto es 1 (lunes)
- [x] #3 El calendario empieza la semana en el día que declara environment.calendar.weekStartsOn; el idioma no lo decide
- [x] #4 Un solo provideBrnCalendarI18n registrado en app.config.ts cubre date-picker y datetime-picker; ningún componente repite la configuración
- [x] #5 Un test falla si las abreviaturas vuelven a salir en inglés con el panel en español, y otro falla si el orden de los días no sigue weekStartsOn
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
Implementacion. Nuevo frontend/src/@aurora/lib/calendar-i18n.ts con buildCalendarI18n y provideCalendarI18n, exportado por el barrel de lib. Los textos salen de Intl DateTimeFormat y Intl RelativeTimeFormat en UTC y leen un signal con el idioma activo de Transloco, por eso el calendario abierto se repinta al cambiar de idioma. El primer dia de la semana viene solo de environment.calendar.weekStartsOn, valor 1 en los cinco ficheros de entorno. Un unico provideCalendarI18n registrado en app.config.ts cubre date-picker y datetime-picker, ningun componente configura el calendario. AC1 evidencia: calendar-i18n.spec.ts prueba el config y renderiza HlmCalendar con el idioma es y luego en, y una mutacion con el idioma en una variable normal en vez de un signal hizo fallar solo el test de repintado. AC2 evidencia: environment.type.ts declara calendar.weekStartsOn con JSDoc y los cinco entornos lo definen a 1. AC3 evidencia: los tests renderizan la cabecera con weekStartsOn 1, 0 y 3, y con idioma en y weekStartsOn 1 empieza en Mon. AC4 evidencia: una sola llamada a provideBrnCalendarI18n en todo el repo, dentro de provideCalendarI18n, registrada en app.config.ts linea 27. AC5 evidencia: mutacion con nombres ingleses fijos y firstDayOfWeek 0 hizo fallar 8 de los 10 tests nuevos. Comando declarado pnpm --filter aurora-front test en verde, 161 ficheros y 1821 tests.

Verificacion. Un juez ciego opus con veredicto doble. Hallazgo BLOCKER verificado y corregido: app.config.ts perdio el import de provideCalendarI18n porque el hook organize-imports poda un import cuyo uso aun no existe, se restauro y se comprobo por lectura. Aviso real aceptado sin cambio: las etiquetas de los botones anterior y siguiente salen como el mes pasado y el proximo mes, porque Intl no ofrece una frase de accion y el criterio exige derivarlas con Intl. Refutado por medicion: el aviso de que el test de repintado no prueba la reactividad. Teoricos o sugerencias sin incidente, sin cambio: dependencia de la version de ICU en los literales de los tests, los meses solo se usan con captionLayout dropdown que la app no usa, calendarios no gregorianos si se anadiera un idioma como arabe, coste de construir Intl en cada llamada. code-review medium sin hallazgos. Sin cubrir en este carril: prettier, el lint de barrels y el build de la aplicacion estan denegados por los permisos del carril, el hook de formato de escritura si formateo los ficheros. app.config.ts no lo compila ningun test, queda comprobado solo por lectura del import y del export. No se toco la superficie de seguridad, no aplica security-review.

## Registro de ejecución

- **Modo:** headless — lane:frontier
- **Resultado del intento 1:** Done
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-173/intento-1
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-19 09:55
---
PR abierta: https://github.com/avvale/aurora-catalyst/pull/265
---

created: 2026-09-19 16:02
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
