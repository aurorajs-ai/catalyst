---
id: T-452
title: Fijar las GitHub Actions por SHA en los workflows y las plantillas
status: Done
assignee:
  - '@carlos'
created_date: '2026-11-26T13:21:20Z'
updated_date: '2026-11-26T14:11:06Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:headless
  - bc:cli
milestone: m-33
dependencies: []
priority: medium
type: chore
ordinal: 326001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: los workflows de catalyst y las plantillas del scaffold referencian las actions por etiqueta (`pnpm/action-setup@v4`, `actions/checkout@v4`, `docker/*@v3`). Una etiqueta se puede mover: quien controle el repositorio de la action ejecuta su código en nuestro CI. `backlog-graph.yml` corre con `contents: write` y `deploy.yml` con `packages: write`, y las plantillas llegan a cada proyecto instalado (IAG7, tradichem).

Evidencia: revisión de seguridad automática sobre `.github/workflows/backlog-graph.yml` de IAG7 tras el upgrade a catalyst-cli 5.1.0 (2026-11-26). Precedente público: `tj-actions/changed-files`, marzo de 2025.

Hecho cuando: toda línea `uses:` de los workflows de catalyst y de las plantillas apunta a un SHA de 40 caracteres con la versión en un comentario.

Test command: pnpm --dir packages/cli test

Files to touch:
- .github/workflows/
- packages/cli/src/templates/pipeline/github/coolify/.github/workflows/deploy.yml
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Cada `uses:` de `.github/workflows/*.yml` apunta a un SHA de 40 caracteres seguido de `# vX.Y.Z`
- [x] #2 Cada `uses:` de `packages/cli/src/templates/pipeline/github/coolify/.github/workflows/deploy.yml` apunta a un SHA con su versión en comentario
- [x] #3 La copia de `backlog-graph.yml` en `packages/cli/src/templates/monorepo/` queda igual que la raíz tras regenerar el espejo del packager
- [x] #4 Cada SHA se comprueba contra la etiqueta publicada de su action (`gh api repos/<owner>/<repo>/git/ref/tags/<tag>`)
- [x] #5 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
- [x] #6 Procesos y reglas de negocio de `cli` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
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
Evidencia:
- AC1/AC2: 41 líneas uses: en .github/workflows/*.yml (9 ficheros) y en las dos plantillas; ninguna sin el patrón @<sha40> # vX.Y.Z.
- Fijado al commit que cada etiqueta flotante resolvía el 2026-11-26 (sin cambio de comportamiento). pnpm/action-setup@v4 apunta a v4.3.0, no a v4.4.0.
- AC3: tras node scripts/packager/publish.mjs, diff de backlog-graph.yml raíz vs plantilla = idéntico. El packager también reescribe 21 ficheros de frontend (Spartan, tsconfig) y .backlog/config.yml: deriva previa en main, fuera del alcance, descartada.
- AC4: las 8 parejas action/etiqueta comprobadas con gh api repos/<repo>/git/ref/tags/<tag> (desreferenciando etiquetas anotadas): todas OK.
- AC5: catalyst-docs-from-spec, modo B — sin cambios (lo que ve el desarrollador no cambia; ninguna página de docs cita estas etiquetas).
- AC6: no existe blueprint/cli: sin procesos ni reglas de negocio — sin cambios.
- DoD1: pnpm --dir packages/cli test → 5227 passing.
- DoD2: Prettier limpio en las líneas del diff; el aviso en deploy.yml:9 (comillas dobles) ya estaba en main.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #789
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-26T14:11:06Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
