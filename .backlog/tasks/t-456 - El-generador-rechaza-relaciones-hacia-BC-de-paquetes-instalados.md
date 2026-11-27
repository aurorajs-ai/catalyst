---
id: T-456
title: El generador rechaza relaciones hacia BC de paquetes instalados
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-11-27T17:41:36Z'
updated_date: '2026-11-27T19:00:10Z'
labels:
  - lane:frontier
  - mode:supervised
  - bc:cli
  - tier:complex
  - path:sdd
milestone: m-33
dependencies: []
priority: high
type: bug
ordinal: 330001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: `catalyst generate` no puede generar ni regenerar un módulo con una relación hacia un BC de un paquete instalado (p. ej. `iam/account`). Un paquete no distribuye sus `*.module.yaml`, y el generador lee el YAML del destino en tres puntos: `assertRelationshipModulePathsExist` (`schema-loader.ts`), `getI18nTableRelations` (16 plantillas de backend) y `getTargetDisplayFieldInfo` (columnas del frontend), ambos en `cross-schema-resolver.ts`.

Evidencia: tradichem-production-planning, CLI 5.1.1, `catalyst generate back module --name=production-planning/production-order-position-event` → `relationship.modulePath "iam/account" does not name an existing schema`. Medido en sesión: con la validación relajada, `getI18nTableRelations` y `getTargetDisplayFieldInfo` lanzan `Schema file not found: .../blueprint/iam/account.module.yaml`. Relajar la validación solo mueve el fallo; deducir los datos del destino sin YAML viola la regla de oro 1.

Decisión (consentimiento del propietario en sesión, Architectural Artifact Gate): cada paquete distribuye los `*.module.yaml` de sus BC como un sidecar nuevo, `module-definitions`, junto a business-rules y manual. El packager los escribe en `templates/backend/module-definitions/<bc>/` (y en el árbol de una framework-solution); el render los copia a `blueprint/<bc>/`. La validación actual queda como está. El monorepo ya demuestra que los YAML de paquete conviven con la puerta de propiedad (`code-writer.ts` no registra las relaciones de un BC de paquete).

Hecho cuando: un proyecto instalado con identity genera un módulo con relación a `iam/account` sin error, y la 5.2.0 está publicada.

Fuera de alcance: cambiar el generador de relaciones; distribuir `.locks/` o `*-lock.json`; proteger el YAML distribuido frente a `sheets pull` o `generate --force`.

Test command: pnpm --dir packages/cli test

Files to touch:
- scripts/packager/lib/package-pipeline.mjs
- scripts/packager/lib/module-definitions-sidecar.mjs
- scripts/packager/lib/index.mjs
- packages/cli/src/generator/handlers/render-project.ts
- packages/cli/src/templates/backend/module-definitions/
- .github/workflows/cli-template-drift-check.yml
- packages/cli/README.md
- packages/cli/CLAUDE.md
- scripts/packager/README.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Test primero en rojo: el packager escribe los `*.module.yaml` de cada BC propio de un paquete en `templates/backend/module-definitions/<bc>/`, y también en el árbol de una framework-solution
- [ ] #2 Test primero en rojo: el render copia el sidecar a `blueprint/<bc>/` solo para los paquetes renderizados, y una framework-solution lo lee de su propio clon
- [ ] #3 Un proyecto instalado con identity genera un módulo con relación many-to-one a `iam/account` sin error, cubierto por un test de extremo a extremo
- [ ] #4 Un destino del proyecto que no existe sigue lanzando el error actual de `assertRelationshipModulePathsExist`
- [ ] #5 `cli-template-drift-check.yml` se dispara cuando cambia un `blueprint/*/*.module.yaml`, cubierto por `drift-check-paths.test.mjs`
- [ ] #6 CLI publicado como 5.2.0 (minor) con el procedimiento de publicación del repositorio
- [ ] #7 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
- [x] #8 Procesos y reglas de negocio de `cli` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios (processes:validate 9 ficheros OK, manual:compile OK, el diff no toca blueprint/<bc> ni pantallas; br:check --branch task/T-456: 0 reglas impactadas en 90 ficheros)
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
2026-11-27: alcance replanteado con el propietario en sesión. El primer enfoque (pasar packageOwnedBoundedContexts a la validación) se descartó: el juez midió que cross-schema-resolver vuelve a fallar sin el YAML del destino. Consentimiento explícito para el sidecar module-definitions; tier sube a complex, vía SDD; versión 5.2.0 en vez de 5.1.2.
<!-- SECTION:NOTES:END -->
