---
id: T-336
title: >-
  Migrar a PostgreSQL 18 la base de datos de QA de tradichem conservando los
  datos
status: Done
assignee: []
created_date: '2026-10-29T11:04:00Z'
updated_date: '2026-10-29T12:07:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:deploy
milestone: m-28
dependencies: []
references:
  - T-332
priority: medium
type: chore
ordinal: 207001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la base de datos de QA de tradichem-pp-aurora corre PostgreSQL 16 y desarrollo ya usa la 18. Hay que pasarla a la 18 conservando sus datos; `provision` no lo hace, porque no modifica una base de datos que ya existe.

Evidencia: medido el 2026-10-29 por SSH en 194.164.160.215: un único contenedor `l1tk7mctt9kxptc0j8v51wdl`, imagen `postgres:16-alpine`, PostgreSQL 16.15 (imagen por defecto de Coolify, porque `provision` no envía ninguna). El local pasó de 14.10 a 18.6 con `pg_dumpall` + restauración y recuento de filas idéntico (631 tablas).

Hecho cuando: la base de datos de QA corre `postgres:18-alpine` con los mismos datos, y la aplicación de QA arranca y permite el login.

Sin código: tarea de operación sobre el servidor, siempre con una persona delante. El método (cambiar la imagen del recurso en Coolify o crear un recurso nuevo) se decide y se mide al empezar; en la 18 los datos viven en /var/lib/postgresql/18/docker, no en /var/lib/postgresql/data.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Hay un volcado completo de la base de datos de QA guardado fuera del servidor antes de cualquier cambio
- [x] #2 La base de datos de QA corre postgres:18-alpine y version() devuelve PostgreSQL 18
- [x] #3 El número de filas de cada tabla coincide antes y después de la migración
- [x] #4 El backend de QA arranca, /api/health responde 200 y el login funciona
- [x] #5 Una pasada de catalyst provision --env quality después de la migración informa de 0 cambios en la base de datos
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
Evidencia (2026-10-29):
- AC1: pg_dump -Fc de tradichem_pp_qa copiado al portátil; sha256 44f012fc1a6f0f3c94c8a79b3d56bf7c8bdd1ca891e7b2968eee32987ccbbb40 idéntico en servidor (/root/qa-pg16.dump) y portátil.
- AC2: recurso nuevo quality-postgres (contenedor bhwuc23y58m1loupa4xfhqba), imagen postgres:18-alpine, version() = PostgreSQL 18.6, volumen en /var/lib/postgresql.
- AC3: recuento exacto por tabla antes/después: 42 tablas, 1430 filas, diff vacío. Rol tradichem_pp_qa_user_readonly conserva SELECT.
- AC4: backend redesplegado (deployment 1o35jllniucke5nlgstdi7eh) con DATABASE_HOST=bhwuc23y58m1loupa4xfhqba; Nest application successfully started; /api/health 200; login confirmado por el propietario.
- AC5: segunda pasada de catalyst provision --env quality sin ningún item database (servidor 0, DNS sin cambios). Reporta 3 variables vacías (GRAPHQL_TYPE_PATH, DATABASE_QUERY_USER, DATABASE_QUERY_PASSWORD) como updated en cada pasada: fallo de idempotencia previo a esta tarea, ajeno a la migración.
Método: el recurso viejo se paró y se renombró a quality-postgres-pg16 (uuid l1tk7mctt9kxptc0j8v51wdl, volumen postgres-data-l1tk7mctt9kxptc0j8v51wdl conservado); provision creó quality-postgres con la 18; pg_restore sin errores. Hubo que reconstruir el CLI: el dist del 2026-10-20 aún creaba postgres:16.

## Registro de ejecución

- **Modo:** supervisada — operación sobre el servidor de QA, siempre con una persona delante
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 0 — revisor: ninguno
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 6 — tipo: otra
- **Fallos de entorno:** red
- **Tiempo de ciclo:** desconocido
- **Fuente:** sin evidencia
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-29T12:06:00Z

---

Cerrada en Done a mano por orden del propietario (2026-10-29). Tarea de operación sin código: no hay rama, PR ni diff, así que los puntos del DoD #1 (tests acotados), #2 (Prettier y barrels) y #4 (PR) no aplican; el #3 se cumple con la evidencia de las notas. Aviso: maintenance.ts devuelve a In Progress un Done sin PR mergeada; si lo hace, la tarea se archiva con este mismo comentario. Pendiente fuera de alcance: borrar el recurso parado quality-postgres-pg16 (l1tk7mctt9kxptc0j8v51wdl) y /root/qa-pg16.dump cuando el propietario lo decida.

---

created: 2026-10-29T12:06:00Z

---

2026-10-29: borrado el recurso quality-postgres-pg16 (l1tk7mctt9kxptc0j8v51wdl) con DeleteResourceJob de Coolify; su volumen postgres-data-l1tk7mctt9kxptc0j8v51wdl ya no existe. QA sigue sana: quality-postgres (18) healthy y /api/health 200. Queda /root/qa-pg16.dump en el servidor.

---

created: 2026-10-29T12:07:00Z

---

2026-10-29: borrado /root/qa-pg16.dump del servidor y la copia /tmp/qa-pg16.dump del contenedor de la 18. La única copia del volcado de la 16 queda en el portátil (scratchpad de la sesión).

---
<!-- COMMENTS:END -->
