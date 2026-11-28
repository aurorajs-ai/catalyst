---
id: T-456
title: El generador rechaza relaciones hacia BC de paquetes instalados
status: Done
assignee:
  - '@carlos'
created_date: '2026-11-27T17:41:36Z'
updated_date: '2026-11-28T00:36:55Z'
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
- [x] #1 Test primero en rojo: el packager escribe los `*.module.yaml` de cada BC propio de un paquete en `templates/backend/module-definitions/<bc>/`, y también en el árbol de una framework-solution
- [x] #2 Test primero en rojo: el render copia el sidecar a `blueprint/<bc>/` solo para los paquetes renderizados, y una framework-solution lo lee de su propio clon
- [x] #3 Un proyecto instalado con identity genera un módulo con relación many-to-one a `iam/account` sin error, cubierto por un test de extremo a extremo
- [x] #4 Un destino del proyecto que no existe sigue lanzando el error actual de `assertRelationshipModulePathsExist`
- [x] #5 `cli-template-drift-check.yml` se dispara cuando cambia un `blueprint/*/*.module.yaml`, cubierto por `drift-check-paths.test.mjs`
- [x] #6 CLI publicado como 5.2.0 (minor) con el procedimiento de publicación del repositorio
- [x] #7 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
- [x] #8 Procesos y reglas de negocio de `cli` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios (processes:validate 9 ficheros OK, manual:compile OK, el diff no toca blueprint/<bc> ni pantallas; br:check --branch task/T-456: 0 reglas impactadas en 90 ficheros)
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
2026-11-27: alcance replanteado con el propietario en sesión. El primer enfoque (pasar packageOwnedBoundedContexts a la validación) se descartó: el juez midió que cross-schema-resolver vuelve a fallar sin el YAML del destino. Consentimiento explícito para el sidecar module-definitions; tier sube a complex, vía SDD; versión 5.2.0 en vez de 5.1.2.

2026-11-27 — evidencia de los criterios (rama task/T-456, cambio OpenSpec ship-package-module-definitions):
- #1: scripts/packager/lib/module-definitions-sidecar.test.mjs (rojo ERR_MODULE_NOT_FOUND → 5/5), package-pipeline.test.mjs caso framework-solution (rojo 17/1 → 18/0), module-definitions-sidecar-mirror.test.mjs (rojo 0/13 → 13/0; 70 YAML en 11 BC; BPP en su árbol de solución). pnpm test:packager 526/526.
- #2: render-project.test.ts describe «module definitions sidecar» (rojo 3/3 → verde): copia a blueprint/<bc>/, solo paquetes renderizados, solución desde su clon.
- #3: generate-project-composition.test.ts «a project module related to a package bounded context generates with no YAML copied by hand» — genera back y front contra iam/account; sin la entrada de SIDECARS falla con «Schema file not found: .../iam/account.module.yaml».
- #4: generate-project-composition.test.ts «a relation to a project target absent from blueprint/ still fails»; assertRelationshipModulePathsExist sin cambios.
- #5: drift-check-paths.test.mjs (rojo SyntaxError export → 7/0); cli-template-drift-check.yml lista blueprint/*/*.module.yaml.
- Suite CLI completa tras fusionar main: 5231 passing, 1 failing intermitente ajeno (new-monorepo-graph-holder, ENOTEMPTY en rmSync; aislado 6/6). Lint exit 0. Prettier OK en líneas cambiadas; lint de barrels: 39 hallazgos previos en backend/frontend generados, ninguno en el diff.
- Verificación: conformidad con el spec PASS; judgment-day con dos jueces ciegos sin BLOCKER/CRITICAL, 5 correcciones verificadas aplicadas, rejuicio acotado: todo resuelto (JUDGMENT: APPROVED). /code-review high: 2 hallazgos rechazados por YAGNI (YAML sin código; paths de scaffold-build-check). Avisos de seguridad de los YAML de reporting/hub → T-457.
- Pendiente tras el merge: #6 publicación 5.2.0 (OTP del propietario) y #7 docs con catalyst-docs-from-spec tras el archivado.

## Registro de ejecución

- **Modo:** supervisada — toca el espejo del packager (`packages/cli/src/templates/`) y un artefacto arquitectónico con consentimiento en sesión
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: corrección de triaje
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** sin evidencia
- **Fuente:** PR #797

2026-11-28 — #6: @aurorajs.dev/catalyst-cli@5.2.0 publicado (commit 7d1e7020b, tag catalyst-cli-v5.2.0; visible en el registro a las 01:24). Tarball verificado con npm pack: 70 YAML en dist/templates/backend/module-definitions/ (incluye iam/account.module.yaml) y render-project.js con la entrada module-definitions. Dos intentos previos de release fallaron por el teardown intermitente de new-monorepo-graph-holder.test.ts (ENOTEMPTY), corregido en PR #798 (reintentos de rmSync + volcado de lo que queda).

2026-11-28 — cambio archivado en openspec/changes/archive/2026-11-28-ship-package-module-definitions (commit fa1c389b1, rama task/T-456): deltas sincronizados en bc-package-manifest (2 MODIFIED) y package-installer-cli (2 ADDED); ambos specs válidos. /business-rules:promote: sin cambios (la propuesta declara «None»). Pendiente: #7 con catalyst-docs-from-spec.

2026-11-28 — #7: documentación técnica actualizada con catalyst-docs-from-spec (modo A) en aurorajs-ai/docs#21: concepto installable-packages, guía install-and-upgrade-packages y referencia module-yaml, en EN y ES; pnpm build sin enlaces rotos. Archivado y tarea 5.3 en la PR #799.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-27T23:41:51Z

---

PR mergeado: tarea completada.

---

created: 2026-11-28T00:26:28Z

---

PR mergeado: tarea completada.

---

created: 2026-11-28T00:29:51Z

---

PR mergeado: tarea completada.

---

created: 2026-11-28T00:36:55Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
