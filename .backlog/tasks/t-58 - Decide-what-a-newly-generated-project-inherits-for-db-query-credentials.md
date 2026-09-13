---
id: T-58
title: >-
  Decidir qué hereda un proyecto recién generado para las credenciales de
  db:query
status: Done
assignee: []
created_date: '2026-09-10 22:34'
updated_date: '2026-09-13 16:57'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:cli'
dependencies: []
references:
  - T-9
  - 'https://github.com/avvale/aurora-catalyst/pull/174'
priority: medium
type: enhancement
ordinal: 10437.5
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
T-9 (PR #144) anadio `pnpm db:query`, que conecta con un rol dedicado de solo lectura via DATABASE_QUERY_USER / DATABASE_QUERY_PASSWORD y FALLA CERRADO si no estan: no hay fallback a DATABASE_USER, porque ese rol es superusuario de Postgres y un SELECT llega entonces al sistema de ficheros del servidor.

En este repositorio el rol y las variables ya existen. Pero packages/cli/src/templates/backend/env/.env es lo que hereda un proyecto RECIEN GENERADO, y no las declara. Ese proyecto nace con el script db:query, con la regla del carril que lo permite, y sin las dos variables: el primer worker que lo intente recibe el error de arranque en vez de una respuesta.

Objetivo: decidir y aplicar que hereda un proyecto nuevo. Como minimo, declarar las dos claves en la plantilla del .env, vacias y comentadas, con una linea que diga que exigen un rol sin el bit de superusuario. Evaluar tambien si el fragmento CREATE ROLE debe viajar en la documentacion del scaffold, y no solo en el skill de este repositorio.

Esto es un cambio del CONTRATO DE GENERACION, no un arreglo: todo proyecto futuro nacera con esas dos variables y con la expectativa de que exista un rol de solo lectura. Por eso pasa por la Architectural Artifact Gate del CLAUDE.md raiz — se presenta la razon, los conflictos, el impacto y la documentacion, y se espera consentimiento humano explicito antes de crear nada.

NO ES DESPACHABLE, en ningun carril: close.ts rechaza packages/cli/src/templates/ en las dos, por ser la salida del espejo del packager. Se trabaja en sesion interactiva. (Medido: templates/backend/env/ NO es destino del packager — este solo escribe templates/backend/application y templates/backend/packages/* — asi que el fichero es fuente escrita a mano y regenerar el espejo no lo pisa. Aun asi el rechazo del close aplica por prefijo.)

Contexto medido en T-9, que explica por que las variables existen: el rol de la aplicacion (aurora-user) es superusuario, `current_setting('is_superuser')` = on, y BEGIN TRANSACTION READ ONLY restringe ESCRITURAS, no lecturas. El detalle vive en backend/.claude/skills/catalyst-schema-migrations/SKILL.md.

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/templates/backend/env/.env
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La plantilla del .env declara DATABASE_QUERY_USER y DATABASE_QUERY_PASSWORD, vacias, con un comentario que exige un rol sin el bit de superusuario
- [x] #2 La decision sobre si el fragmento CREATE ROLE viaja en la documentacion del scaffold esta tomada y registrada, con su razon
- [x] #3 El cambio del contrato de generacion se presento a una persona (razon, conflictos, impacto, documentacion) y hay consentimiento explicito antes de aplicarlo
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: claude-opus-5 (sesión supervisada 2b6cba40-ddb2-4771-8835-bb4d8b50adb5)
created: 2026-09-13 14:36
---
**Bloqueada por un permiso existente, antes de cualquier cambio de fuente.**

**Causa.** La ruta objetivo es `/Users/carlos/Projects/aurora/aurora-catalyst/.claude/worktrees/T-58/packages/cli/src/templates/backend/env/.env`. Git la sigue en `origin/main` a5f144971. La regla de denegación está en `~/.claude/settings.json` → `permissions.deny`: `Read(.env)`, `Read(.env.*)`, `Edit(.env)` y `Edit(.env.*)`. Solo consulté las entradas de `permissions.deny` que contienen `env`. En `.claude/settings.json` del proyecto no hay ninguna. No revisé `settings.local.json` ni la configuración gestionada. Ni leí ni modifiqué el contenido del fichero.

**Denegación registrada.** El comando `cd packages/cli/src/templates/backend/env && ls -la && sed -E '<máscara de valores>' .env` falló con este mensaje: `sed to '/Users/carlos/Projects/aurora/aurora-catalyst/.claude/worktrees/T-58/.env' was blocked by a deny rule.` El comando no se ejecutó, tampoco el `ls`.

**Discrepancia de ruta (inferencia, no demostrada desde el código del harness).** El mensaje nombra `.env` en la raíz del worktree y no la plantilla. En ese momento el cwd de la sesión era la raíz del worktree, porque EnterWorktree acababa de fijarlo. El comando empezaba con un `cd` relativo. La ruta del mensaje es exactamente cwd + `.env`. Esto es compatible con una resolución estática del argumento relativo de `sed` contra el cwd, sin aplicar el `cd` anterior. No tengo acceso al código del verificador de permisos, así que no puedo demostrarlo. En ningún caso el fichero real de la raíz era el objetivo.

**Decisión técnica tomada con autoridad de supervisión delegada (NO es el consentimiento humano final del AC #3).**
- Alternativa A aceptada: la plantilla declara `DATABASE_QUERY_USER=` y `DATABASE_QUERY_PASSWORD=` vacías, cada una en su propia línea. Un comentario previo exige un rol sin bit de superusuario y sin pertenencia a `pg_read_server_files` / `pg_write_server_files` / `pg_execute_server_program`, y apunta a `.claude/skills/catalyst-schema-migrations/SKILL.md`. Se añade un test de contrato en la suite existente de `packages/cli`.
- AC #2: el fragmento `CREATE ROLE` NO se duplica en `README.md`. Razón: ya viaja en el scaffold (`packages/cli/src/templates/backend/application/.claude/skills/catalyst-schema-migrations/SKILL.md:146`). `copyDirRecursive` copia `.claude/` porque solo excluye `coverage`, `dist` y `node_modules`. El mensaje de error de `query.ts:122` ya apunta a ese skill. `templates/backend/application/README.md` es salida del espejo del packager, y una segunda copia del SQL se desincroniza.
- Descartadas: B (duplicar en README), C (aprovisionar el rol automáticamente) y D (valores por defecto con una contraseña conocida).
- Hallazgo del código, sin ejecución: un comentario en la misma línea (`DATABASE_QUERY_USER= # x`) no se elimina en `loadEnvFile` (`query.ts:55-90`) y deja un usuario no vacío `# x`.
- El fallo cerrado se mantiene: una cadena vacía cae en el rechazo de `resolveQueryCredentials` y no hay fallback a `DATABASE_USER`.

**AC sin marcar.** #1 no está aplicado. #2 tiene la decisión registrada aquí, pero se marca junto al cambio. #3 no tiene consentimiento humano final.

**El supervisor NO autoriza:** añadir con `>>`, leer el contenido con `git show` o `git diff`, rutas alternativas, cambios de permisos o de configuración, ni otra forma de sortear la regla. La regla de denegación tiene precedencia sobre allow, según la lectura del supervisor de la documentación, que no verifiqué. Por eso un `--allowedTools` acotado no la vence.

**Acción concreta para liberar.** El propietario de `~/.claude/settings.json` resuelve de forma autorizada cómo se aplica la regla a la plantilla. Otra opción: una persona aplica el bloque de la alternativa A. Después se reanuda en el worktree `.claude/worktrees/T-58`, rama `task/T-58` (base a5f144971, sin commits ni cambios), con TDD, `pnpm cli:test` coordinado con T-21 y la PR a `main`.
---

author: claude-opus-5 (sesión interactiva)
created: 2026-09-13 16:16
---
**Desbloqueada por la persona propietaria.** En sesión interactiva, tras la explicación de la alternativa A, la persona aceptó la alternativa y añadió a mano `DATABASE_QUERY_USER=` y `DATABASE_QUERY_PASSWORD=` en la plantilla. La IA no leyó el contenido del fichero. Esto es el consentimiento explícito del AC #3.

La edición se hizo en el checkout principal. Se movió con `git stash` al worktree `T-58`, que antes se rebasó sobre `main` (4cbd32fa6). El stash se aplica DESPUÉS de ver el test de contrato en rojo, para que TDD sea real.
---

author: claude-opus-5 (sesión interactiva)
created: 2026-09-13 16:47
---
**Criterios marcados con su evidencia.**

- **AC #1.** La plantilla declara las dos claves vacías con el aviso encima. Evidencia: `packages/cli/test/codegen/backend/backend-env-template-query-credentials.test.ts` → `3 passing`. El contenido del `.env` no se leyó en ningún momento; el test es la única evidencia admisible bajo la regla de denegación.
- **AC #2.** Decisión registrada en el comentario #1 y verificada de forma independiente por el revisor: el fragmento `CREATE ROLE` NO se duplica. Ya viaja en `packages/cli/src/templates/backend/application/.claude/skills/catalyst-schema-migrations/SKILL.md:146`, y `copyDirRecursive` (`handler-utils.ts:19`) solo excluye `coverage`, `dist` y `node_modules`, así que `.claude/` llega a todo proyecto generado. `templates/backend/application/README.md` no contiene `CREATE ROLE` ni `DATABASE_QUERY`: no se introdujo duplicación.
- **AC #3.** Consentimiento humano explícito en sesión interactiva. La persona aceptó la alternativa A tras la explicación del gate y editó la plantilla con su propia mano.

**Puertas de calidad ejecutadas.**

- Suite completa `pnpm --dir packages/cli test`: **2626 passing, 0 failing**, `exit 0`. Lint del `posttest`: 0 errores, 65 avisos preexistentes, ninguno en el fichero nuevo.
- **Puerta de seguridad** (superficie `env` + credenciales), contexto limpio. Sin hallazgos causados por el diff. Verificado: `resolveQueryCredentials` usa `if (!user)`, así que rechaza la cadena vacía igual que la ausencia, y aborta antes de construir el `Pool` — un usuario vacío nunca llega a libpq ni cae al usuario del sistema operativo. Ningún otro consumidor lee esas variables (ni docker, ni CI, ni la config de la app). `PRIVILEGE_PROBE_QUERY` (`query.ts:139-143`) comprueba en vivo `is_superuser` y la pertenencia a los roles de ficheros tras el `BEGIN` y antes de la consulta del llamante.
- **Puerta de verificación** (`/code-review` equivalente, contexto limpio) con anexo de conformidad. Tres defectos confirmados en el test, los tres corregidos antes del commit.

**Correcciones aplicadas tras la revisión.**

1. Las dos primeras aserciones exigían igualdad literal `KEY=`. Era MÁS estricto que el contrato real: `loadEnvFile` recorta clave y valor, y el propio fichero ya escribe otras claves como `DATABASE_USER = postgres`. Ahora usan `^KEY\s*=\s*$` sobre la línea recortada: tolera espacios y CRLF, y sigue rechazando cualquier valor, incluido `KEY= # x`.
2. La tercera aserción rompía con una línea en blanco entre el comentario y las claves. El recorrido hacia arriba ahora salta separadores vacíos.
3. El aviso se busca como `superuser|superusuario`, no solo la forma inglesa.
4. El test se movió de `test/generator/handlers/` a `test/codegen/backend/`, junto a `shared-module-scaffold-i18n-embedded.test.ts`, que su propia cabecera cita como modelo. Sus vecinos anteriores ejercitan funciones del generador; este lee un fichero estático del scaffold.

**Incidente de permisos, dos veces.** Los dos revisores imprimieron líneas del `.env` con búsquedas amplias (`grep -rn` / `--include="*.env"`), pese a la prohibición explícita en sus prompts. Se vieron nombres de clave y `DATABASE_USER = postgres`; ninguna contraseña. La regla de denegación del harness cubre `Read`/`Edit`, no un `grep` recursivo que casa el fichero de paso. Una instrucción en el prompt no basta para esa vía.

**Pendiente declinado, sin construir.** No existe test extremo a extremo que compruebe que las dos claves aterrizan en el `backend/.env` de un proyecto recién generado. La copia es un `fs.copyFileSync` de una línea y la ruta ya está cubierta por `copy-dir-recursive`/`monorepo.handler`. Se deja anotado, no se crea artefacto nuevo.
---

created: 2026-09-13 16:57
---
PR mergeado: tarea completada.
---

author: claude-opus-5 (sesión interactiva)
created: 2026-09-13 16:57
---
**Cerrada.** PR #174 mergeada el 2026-09-13 16:57 UTC, commit de merge `3f9d6d1fb`. Verificado con `git branch -r --contains 3be381112`: el commit está en `origin/main`.

Limpieza hecha antes de marcar Done, para que ninguna rama fantasma revierta el estado: la rama remota `task/T-58` ya no existía tras el merge, el worktree `.claude/worktrees/T-58` se retiró sin cambios pendientes y la rama local se borró.
---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
PR #174 abierta a `main` desde `task/T-58`, commit `3be381112`.

La plantilla `.env` del scaffold declara ahora `DATABASE_QUERY_USER` y `DATABASE_QUERY_PASSWORD` vacías, con un comentario encima que exige un rol sin el bit de superusuario. Un test de contrato en `packages/cli/test/codegen/backend/` fija esa forma: tolera espacios alrededor del `=` y CRLF, y rechaza cualquier valor, incluido un comentario en la misma línea.

El fragmento `CREATE ROLE` no se duplicó en el README: ya viaja en el skill `catalyst-schema-migrations` del propio scaffold, que `copyDirRecursive` copia a todo proyecto generado.

Suite completa: 2626 correctas, 0 fallos. Puerta de seguridad sin hallazgos. Puerta de verificación con 3 defectos en el test, corregidos antes del commit.

Pendiente declinado: no hay test extremo a extremo de que las dos claves aterricen en el `backend/.env` de un proyecto recién generado. La copia es un `fs.copyFileSync` de una línea, ya cubierto por los tests de `copy-dir-recursive` y `monorepo.handler`.
<!-- SECTION:FINAL_SUMMARY:END -->
