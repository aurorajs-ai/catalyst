---
id: T-234
title: >-
  Instalar tools sin identity: los BC declaran su BC y sus permisos sin depender
  de IAM
status: In Progress
assignee: []
created_date: '2026-10-01 12:55'
updated_date: '2026-10-01 12:56'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:cli'
dependencies: []
references:
  - T-176
priority: high
type: enhancement
ordinal: 105001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: tools no se puede instalar sin el paquete identity, aunque @bridges desacopla los BC. Una aplicación con SSO de Azure y sin IAM no podría usar tools. El mismo acoplamiento afecta a todo BC generado.
Evidencia: medido el 2026-10-01 en T-176. El único import de tools hacia otro BC es backend/src/@api/tools/tools.seeder.ts:6-13, que inyecta IAM_BOUNDED_CONTEXT_SEEDER e IAM_PERMISSION_SEEDER de @bridges/iam. La plantilla packages/cli/src/templates/codegen/backend/@api/__bounded_context_name__.seeder.ts.eta (líneas 9-10) emite ese import en todo BC: 17 de 20 seeders lo llevan. bridges.module.ts mezcla iam, o-auth y tools, y wireBridgesModule solo cablea IAM. No hay paquete tools en BACK_PACKAGES ni en FRONT_PACKAGES. El frontend de tools no importa iam ni o-auth.
Hecho cuando: una aplicación creada con catalyst new instala tools como paquete propio, sin identity, y compila y arranca; con IAM instalado, los BC y permisos se siguen registrando al arrancar.

Diseño a decidir en /opsx:explore con el propietario. Opción recomendada: contrato neutro en core-back (cada BC declara su BC y sus permisos con un token multi-provider; IAM recoge las declaraciones al arrancar). Alternativa: port neutro en el andamiaje base con un adaptador vacío. core-back ya define SeederBoundedContext y SeederPermission en packages/core-back/src/domain/types/aurora.types.ts:104-118.

Test command: pnpm cli:test

Files to touch:
- packages/core-back/src/
- packages/cli/src/templates/codegen/backend/@api/
- packages/cli/src/generator/
- scripts/packager/
- backend/src/@api/
- backend/src/@app/iam/
- backend/src/@bridges/
- openspec/changes/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Una aplicación creada con catalyst new más solo el paquete tools compila y arranca, sin identity
- [ ] #2 Ningún seeder generado importa @bridges/iam para registrar su BC y sus permisos
- [ ] #3 Con IAM instalado, el arranque registra en IAM los BC y permisos de todos los BC instalados
- [ ] #4 tools se distribuye como paquete propio de catalyst add, en backend y frontend
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
