---
id: T-58
title: >-
  Decidir qué hereda un proyecto recién generado para las credenciales de
  db:query
status: In Progress
assignee: []
created_date: '2026-09-10 22:34'
updated_date: '2026-09-13 14:20'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:cli'
dependencies: []
references:
  - T-9
priority: medium
type: enhancement
ordinal: 27500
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
- [ ] #1 La plantilla del .env declara DATABASE_QUERY_USER y DATABASE_QUERY_PASSWORD, vacias, con un comentario que exige un rol sin el bit de superusuario
- [ ] #2 La decision sobre si el fragmento CREATE ROLE viaja en la documentacion del scaffold esta tomada y registrada, con su razon
- [ ] #3 El cambio del contrato de generacion se presento a una persona (razon, conflictos, impacto, documentacion) y hay consentimiento explicito antes de aplicarlo
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
