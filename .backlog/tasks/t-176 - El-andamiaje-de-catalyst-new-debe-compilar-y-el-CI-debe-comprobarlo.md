---
id: T-176
title: 'El andamiaje de catalyst new debe compilar, y el CI debe comprobarlo'
status: In Progress
assignee: []
created_date: '2026-09-20 20:48'
updated_date: '2026-09-20 21:49'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:cli'
dependencies: []
references:
  - T-174
  - T-170
  - openspec/changes/verify-scaffolded-app-builds/proposal.md
priority: high
type: bug
ordinal: 53001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: un backend creado con catalyst new no compila. La plantilla packages/cli/src/templates/backend/application llega con src/@app y src/@api vacíos, pero sus ficheros agregadores siguen importando módulos de negocio que el andamiaje no distribuye. Ninguna comprobación lo detecta: test:packager y cli-template-drift-check solo comparan el espejo con una regeneración de sí mismo. El CLI 2.0.0 publicado el 2026-09-20 lleva ese andamiaje, igual que la 1.1.3.
Evidencia: nest build sobre una copia de la plantilla da 158 errores (medido en T-174, 2026-09-20). src/@config/drizzle/aurora-field-schemas.ts importa 60 módulos de @app que no existen en el andamiaje, y bridges.module.ts usa 9 identificadores sin import; en main ocurría lo mismo antes de T-174. Cinco funciones de scripts/packager/lib/code-writer.mjs fallan en silencio cuando no encuentran lo que deben quitar (removeDecoratorProperty, changeProviderUseClass, removeCallExpressionArgument, removeProviderFromArray, removeObjectProperty); removeImport ya lanza un error. La cabecera de scripts/release-cli.ts avisa NO PUBLICAR TODAVÍA por esta causa.
Hecho cuando: un backend y un frontend ensamblados con catalyst new compilan sin ediciones a mano, y un job de CI lo comprueba en cada PR que toque el empaquetador o las plantillas.

El cambio OpenSpec verify-scaffolded-app-builds ya existe, con 0 de 26 tareas: se aplica con /opsx:apply, no se vuelve a proponer. Su propuesta es del 2026-08-05 y cita cifras anteriores a T-174 (6 + 5 módulos): hay que revisarla contra el estado actual antes de aplicarla.

Test command: pnpm test:packager

Files to touch:
- scripts/packager/
- packages/cli/src/templates/
- .github/workflows/
- scripts/release-cli.ts
- openspec/changes/verify-scaffolded-app-builds/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Un backend ensamblado con catalyst new compila con nest build sin ninguna edición a mano, y su grafo carga con node -e "await import('./dist/src/app.module.js')"
- [ ] #2 Un frontend ensamblado con catalyst new compila sin ninguna edición a mano
- [ ] #3 Un job de CI ensambla un andamiaje completo y lo compila en cada PR que toque scripts/packager/ o packages/cli/src/templates/, y falla si no compila
- [ ] #4 Los pasos de limpieza del backend deciden qué quitar a partir de los imports reales, no de una lista de nombres de contexto
- [ ] #5 Ninguna función del empaquetador ignora en silencio un elemento que debía quitar y no encuentra: el empaquetador aborta nombrando el fichero y el elemento
- [ ] #6 Se retira el aviso NO PUBLICAR TODAVÍA de la cabecera de scripts/release-cli.ts
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
