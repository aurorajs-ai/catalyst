---
id: T-344
title: >-
  Instalar el dashboard como paquete y registrar los widgets de cada BC al
  instalarlo
status: In Progress
assignee: []
created_date: '2026-10-30T18:23:00Z'
updated_date: '2026-10-30T19:47:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:cli
dependencies:
  - T-338.1
references:
  - T-320
  - https://github.com/avvale/aurora-catalyst/pull/586
  - packages/cli/src/generator/packages/installers/front/reporting.ts
  - >-
    packages/cli/src/templates/frontend/application/src/app/aurora-widget.providers.ts
priority: medium
type: feature
ordinal: 215001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: en un proyecto instalado, ningún widget de un BC aparece. `catalyst add` copia los ficheros `<bc>.widgets.ts`, pero ningún instalador los añade a `aurora-widget.providers.ts`, y el dashboard (la página que pinta los widgets) no es un paquete instalable.

Evidencia (origin/main, 2026-10-30):
- `aurora-widget.providers.ts` de la plantilla de la aplicación tiene el array `auroraWidgetProviders` vacío.
- iam, o-auth, queue-manager y reporting publican `<bc>.widgets.ts`; sus instaladores front no los registran (`reporting.ts` lo dice: «they need the dashboard host, which no package installs»).
- `templates/frontend/packages/dashboard` existe, pero `PACKAGES` (`generator/domain/config.ts`) no lo declara. Su backend (`backend/src/@app/dashboard`, guarda el diseño de cada usuario) no está en las plantillas.

Diseño acordado con el owner: el registro de widgets es del framework (`@aurora/modules/widget`), así que el instalador de cada BC añade su `<bc>WidgetProviders` al agregador SIEMPRE, exista o no el dashboard. El paquete del dashboard solo instala el host y su backend; no busca BC ni registra widgets. El orden de instalación da igual.

Hecho cuando: instalar los BC y el dashboard en cualquier orden deja todos los widgets de los BC instalados en el catálogo del dashboard.

Test command: pnpm --dir packages/cli test

Files to touch:
- packages/cli/src/generator/domain/config.ts
- packages/cli/src/generator/engine/code-writer/code-writer.ts
- packages/cli/src/generator/packages/installers/front/
- packages/cli/src/generator/packages/installers/back/
- packages/cli/test/
- scripts/packager/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El instalador front de cada BC que publica widgets (identity: iam y o-auth; queue-manager; reporting) añade su `<bc>WidgetProviders` a `aurora-widget.providers.ts`, con o sin el dashboard instalado
- [ ] #2 El registro es idempotente: instalar el mismo BC dos veces no duplica la entrada en `auroraWidgetProviders`
- [ ] #3 `catalyst add dashboard` instala la mitad front (página host) y la mitad back (BC dashboard con el diseño por usuario), y conecta su ruta y su navegación
- [ ] #4 El instalador del dashboard no registra widgets ni consulta qué BC están instalados
- [ ] #5 Medido en una aplicación nueva: instalar queue-manager antes y después del dashboard muestra en los dos casos sus widgets en el catálogo
- [ ] #6 El comentario de `installers/front/reporting.ts` que dice que no registra widgets queda actualizado al comportamiento nuevo
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
