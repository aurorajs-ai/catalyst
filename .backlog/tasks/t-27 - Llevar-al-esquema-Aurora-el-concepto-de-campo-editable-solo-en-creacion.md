---
id: T-27
title: Llevar al esquema Aurora el concepto de campo editable solo en creacion
status: To Do
assignee: []
created_date: '2026-09-09 13:18'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'bc:cli'
  - 'kind:architecture'
  - 'needs:human-consent'
milestone: m-2
dependencies: []
references:
  - T-18
  - 'https://github.com/avvale/aurora-catalyst/pull/119'
  - cliter/iam/business-rules/account.md
priority: low
type: enhancement
ordinal: 34000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
ATENCION: ESTA TAREA NO SE PUEDE EMPEZAR SIN CONSENTIMIENTO HUMANO EXPLICITO.

Cambia el contrato de generacion y la forma de las plantillas de `packages/cli/`, asi que es un
ARTEFACTO ARQUITECTONICO segun la puerta CUARTA del CLAUDE.md raiz. Quien la trabaje debe presentar
primero los cinco pasos de esa puerta (razon con evidencia, conflicto con artefactos existentes,
impacto en el resto de la arquitectura, documentacion de uso futuro) y PARAR a esperar respuesta.
Una recomendacion de un revisor, de una skill o de esta propia tarea NO es consentimiento.

## El hueco

El esquema Aurora tiene `readonly: true`, pero significa "NUNCA editable": el codegen excluye la
propiedad de las tres pasadas del formulario (render, modelo, validadores), el `*.field-schema.ts`
emite `readonly: true`, y el runtime devuelve 400 si la clave llega.

Eso NO sirve para un campo que se elige al crear y despues queda congelado. Marcarlo `readonly`
romperia la creacion, porque el handler de create comparte el mismo `FieldSchema`.

Al esquema le falta un tercer estado: EDITABLE SOLO EN CREACION.

## Por que importa

Ese hueco es la razon de que la guarda de T-18 este escrita a mano, en dos handlers, mas el bloqueo
del formulario, mas la regla de negocio. El siguiente campo con la misma necesidad — y los habra:
codigos, referencias externas, cualquier discriminador de naturaleza — repetira el mismo codigo a
mano. Es deuda que se multiplica por campo, no por proyecto.

## Lo que habria que evaluar antes de construir nada

- Si el mecanismo correcto es una propiedad nueva del YAML, o una variante de `readonly`, o algo que
  ya existe y no se esta usando bien. Este es el filtro anti-proliferacion: la mayoria de las
  necesidades de "artefacto nuevo" son un artefacto existente mal usado.
- Que emitiria el codegen: bloqueo en el formulario en modo edicion, exclusion del input de update,
  y guarda en el handler de update. Los tres, o solo algunos.
- Que pasa con los modulos ya generados que hoy llevan la guarda a mano (iam/account). Convivencia o
  migracion.
- Que constrine a futuro y que cuesta retirarlo.

## Precedente medido

T-18 (PR #119) implemento el invariante a mano para `IamAccount.type`. Ese codigo es el caso de
prueba: si la propiedad nueva existiese, ese handler no deberia necesitar la guarda escrita a mano.

Test command: pnpm cli:test

Files to touch:
- packages/cli/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Los cinco pasos de la puerta CUARTA estan presentados por escrito y hay consentimiento humano explicito registrado ANTES de tocar codigo
- [ ] #2 Esta evaluado y escrito si algun mecanismo existente ya cubre la necesidad, mecanismo por mecanismo
- [ ] #3 El esquema Aurora expresa 'editable solo en creacion' de forma declarativa
- [ ] #4 Un modulo generado con esa propiedad produce el bloqueo en formulario Y la guarda en el handler de update, sin codigo escrito a mano
- [ ] #5 Esta escrito que pasa con iam/account, que hoy lleva la guarda a mano
- [ ] #6 Esta documentado donde el proximo lector encuentra que va y que NO va en esa propiedad
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
