---
id: doc-10
title: Línea base de estadísticas del harness
type: other
created_date: '2026-09-19 18:45'
updated_date: '2026-09-19 18:45'
---
Mediciones del tablero, del carril despachado y del flujo SDD, tomadas para comparar su evolución.
Cada medición es una sección con fecha. Una medición nueva se AÑADE debajo de la anterior, con los
mismos comandos (§ Método), y no pisa ninguna.

## Medición del 2026-09-19

Tomada sobre `main` en `fc915cfb0`, 15 días después del primer commit de `.backlog/` (2026-09-04).

### Tablero

| Dato | Valor |
| --- | --- |
| Tareas totales (`tasks` 52 + `completed` 124 + `archive` 8) | 184 |
| `path:sdd` / `path:direct` | 36 (20 %) / 148 (80 %) |
| Tareas `bc:harness` totales | 54 de 184 (29 %) |
| Tareas `bc:harness` cerradas | 52 de 124 (42 %) |
| Tareas `bc:harness` abiertas | 0 de 52 |
| Commits desde el 2026-09-04, sin merges ni `sync board state` | 675: harness 168 (25 %), producto 451 (67 %) |
| Código del despachador (`scripts/backlog/*.ts`, sin tests) | 14.684 líneas en 19 ficheros |
| Tests del despachador | 23.114 líneas (1,6 por línea de código) |
| Texto de normas: Backlog / OpenSpec / `CLAUDE.md` raíz | 1.917 / 2.373 / 410 líneas |

Tareas `bc:harness` creadas por día de septiembre:

| Día | 05 | 07 | 08 | 09 | 10 | 11 | 13 | 14 | 15 | 17 | 18 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Tareas | 1 | 1 | 8 | 13 | 13 | 3 | 7 | 2 | 4 | 1 | 1 |

### Carril despachado

Fuente: el bloque «Registro de ejecución» de cada tarea. Lo tienen 75 de 184 tareas (41 %).

| Dato | Valor |
| --- | --- |
| Headless / supervisadas | 44 (59 %) / 31 (41 %) |
| Headless por carril | 42 `lane:frontier`, 2 `lane:local` |
| Headless con `Done` en el intento 1 | 24 de 44 (55 %) |
| Headless con 0 intervenciones humanas | 23 de 44 (52 %) |
| Intento 1 en `Blocked (needs-guidance)` | 10 |
| Intento 1 con reintento | 5 |
| Intento 1 con fallo (`crash` 2, `unnamed-failure` 2) | 4 |
| Intento 1 en `Blocked (success)` | 1 |
| Supervisadas que rescatan un intento headless muerto | 5 de 31 |
| Headless por área | harness 20, biller 11, cli 5, framework 3, otras 5 |

24 de las 44 tareas headless son trabajo de producto o de framework, no del harness sobre sí mismo.

### SDD / OpenSpec

| Dato | Valor |
| --- | --- |
| Cambios archivados antes / desde el 2026-09-04 | 189 / 23 (26 tras el PR #266 del mismo día) |
| Latencia entre el último trabajo y el archivo | mismo día o el siguiente en 28 de 28 cambios de septiembre |
| Cambios activos | 10 antes del PR #266, 7 después |
| Cambios activos sin tarea y con 0 casillas marcadas | 4, parados desde julio y agosto |
| Propuestas desde el 2026-09-04 que llevan el id de su tarea | 15 de 33 |
| Specs acumuladas en `openspec/specs/` | 158 ficheros, 256.566 palabras (159 tras el PR #266) |
| `openspec validate --specs --strict` | 88 correctas, 71 con fallos (casi todos por `## Purpose` en `TBD`) |
| Texto que se lee por unidad de trabajo: vía directa / vía SDD | ~770 palabras / ~1.100 + ~7.800 |
| Mediana de palabras por tarea: `path:sdd` / `path:direct` | 1.119 / 767 |

Los 4 cambios activos sin tarea: `fix-translation-editing-ux`, `systematize-translated-errors`,
`verify-scaffolded-app-builds` y `add-bpp-supplier-document-flow`.

### Lectura

- El pico de tareas de harness duró tres días (del 8 al 10) y converge: no queda ninguna abierta.
- Una de cada dos tareas despachadas termina sola, desde `Queued` hasta el PR mergeado.
- 10 de los 20 primeros intentos que no cerraron pararon para preguntar: es el diseño, no un fallo.
- El archivo de un cambio va después del merge y se cumple sin ninguna señal en el tablero.
- Entre tareas y SDD hay 2 funciones duplicadas de 11: el motivo del trabajo, y los criterios de
  aceptación frente a los escenarios de la spec. SDD se justifica como productor de specs.

### Señales a vigilar

1. Tareas `bc:harness` creadas por día. Si sube, el harness vuelve a consumirse a sí mismo.
2. Headless con `Done` en el intento 1 (55 %).
3. Supervisadas que rescatan un intento headless muerto (5 de 31). Varias citan un límite agotado.

## Método

Se ejecuta desde la raíz del checkout principal.

```bash
# Modo de ejecución
grep -rh "^- \*\*Modo:\*\*" .backlog/tasks .backlog/completed .backlog/archive/tasks \
  | cut -c1-60 | sort | uniq -c | sort -rn

# Resultado del intento 1 e intervenciones humanas, solo headless
grep -rh -A4 "^- \*\*Modo:\*\* headless" .backlog/tasks .backlog/completed .backlog/archive/tasks \
  | grep "Resultado del intento 1\|Intervenciones humanas" | cut -c1-70 | sort | uniq -c | sort -rn

# Headless por área
grep -rl "Modo:\*\* headless" .backlog/tasks .backlog/completed .backlog/archive/tasks \
  | xargs -I{} grep -h -m1 -o "bc:[a-z-]*" "{}" | sort | uniq -c | sort -rn

# Commits de harness y de producto
git log --since=2026-09-04 --no-merges --format=%s -- scripts/backlog .claude .backlog/docs CLAUDE.md \
  | grep -vc "sync board state"
git log --since=2026-09-04 --no-merges --format=%s -- backend/src frontend/src packages \
  | grep -vc "sync board state"
```

Límites de las cifras:

- Las etiquetas (`path:`, `tier:`, `bc:`) se leen solo del front matter
  (`sed -n '/^labels:/,/^[a-z_A-Z]*:/p'`). Un `grep` sobre el fichero entero cuenta de más: da 28
  `path:sdd` en `completed` donde el front matter da 25.
- Del «Registro de ejecución» solo son fiables tres campos: Modo, Resultado del intento 1 e
  Intervenciones humanas. «Rondas de corrección», «Fallos de entorno» y «Tiempo de ciclo» salen
  `desconocido`.
- El modo de una tarea supervisada es texto libre con su motivo. Sirve para leer, no para agrupar.
