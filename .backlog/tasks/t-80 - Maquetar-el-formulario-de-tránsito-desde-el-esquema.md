---
id: T-80
title: Maquetar el formulario de tránsito desde el esquema
status: In Progress
assignee: []
created_date: '2026-09-14 08:37'
updated_date: '2026-09-14 10:54'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:biller'
milestone: m-5
dependencies: []
references:
  - T-74
  - T-73
  - T-51
  - T-39
  - 'http://localhost:4200/biller/transit/new'
priority: medium
type: enhancement
ordinal: 2000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Maquetar el formulario de tránsito con la skill `catalyst-form-composer-auditor` (frontend/.claude/skills/catalyst-form-composer-auditor/SKILL.md), declarando el resultado en el esquema y regenerando. Misma disciplina que T-39 (cliente), T-51 (tarifa), T-73 (dispositivo) y T-74 (servicio): el maquetado vive en el YAML, nunca en una edición a mano del componente generado.

Problema: `cliter/biller/transit.aurora.yaml` no declara `widget.group`, `widget.span` ni `widget.detailSort` en ninguna propiedad, así que los 14 campos del alta salen planos y con los anchos del fallback `getDefaultSpan`. Pantalla: http://localhost:4200/biller/transit/new — el mismo componente sirve el alta y la edición.

Evidencia (medida el 2026-09-14 en `frontend/src/app/domains/admin/apps/biller/transit/features/transit-form.component.ts`, clases `md:col-span-*`): externalId 6, deviceId 4, customerId 4, eventType 3, businessLine 3, occurredAt 3, description 12, baseAmount 4, discountAmount 4, taxRate 4, netAmount 4, grossAmount 4, entry 12, route 12. Las filas resuelven a 10, 10, 3, 12, 12, 8, 12 y 12: cuatro quedan cortas, y la de `occurredAt` deja nueve columnas vacías. Verifica estas cifras leyendo el componente antes de cambiar nada.

El módulo sigue en modo `view`: 14 campos no caben con holgura en un dialog. No cambies `front.detailMode` salvo que la skill lo justifique por escrito en la PR.

Contexto de dominio para el agrupado: los cinco importes (`baseAmount`, `discountAmount`, `taxRate`, `netAmount`, `grossAmount`) llegan ya valorados por la concesionaria y el biller nunca los recalcula (BR-BILLER-003). Deben leerse como un bloque propio.

Reglas mecánicas que atan cualquier diseño:
1. `applyAutoExpand` (`packages/cli/src/generator/domain/property-width.ts:116-136`) corre POR CONTENEDOR — cada `group`, o el formulario entero si no hay grupos — y ensancha el ÚLTIMO campo del contenedor cuando la última fila queda corta. Lo que decide es que cada FILA cierre en 12 exactos, no la suma del grupo: `[7,7,10]` se emite como `[7,7,12]` pese a sumar 24.
2. El sort de `detailSort` es GLOBAL y el agrupado es por primera aparición: si los `detailSort` de un grupo no son contiguos, el grupo se parte en dos secciones con el mismo título.
3. El título de un grupo se emite como `t('biller.transit.<PascalCase(group)>')`, el mismo espacio de claves que las etiquetas de campo: no llames a un grupo como un campo existente. El generador siembra la clave (T-42), pero añade la traducción en `frontend/public/i18n/biller/{es,en}.json`.

Regenera con el CLI del propio slot, en dos pasos y en este orden:

    pnpm cli:build
    node packages/cli/bin/run.js generate front module --name=biller/transit --force

El build no es opcional: el aprovisionamiento borra `packages/cli/dist` en cada adquisición. `--force` es obligatorio o la regeneración es un no-op silencioso. No uses el binario global `catalyst`: resuelve al checkout principal. Después revisa `git status` por si cambiaron `biller-icons.providers.ts` o `biller.navigation.ts` (una regeneración parcial los reescribe sin dejar `.origin`; revértelos si cambiaron) y ejecuta `catalyst origin list`.

Hecho cuando: el formulario de tránsito abre agrupado y sin filas cortas, y todo el maquetado está declarado en el esquema.

Test command: pnpm --filter aurora-front test

Files to touch:
- cliter/biller/transit.aurora.yaml
- frontend/src/app/domains/admin/apps/biller/transit/
- frontend/public/i18n/biller/es.json
- frontend/public/i18n/biller/en.json
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 transit.aurora.yaml declara widget.group, detailSort y span en cada campo visible del formulario, y ninguna propiedad de maquetado queda escrita a mano en el componente
- [ ] #2 Cada fila del formulario regenerado cierra en 12 exactos: applyAutoExpand no ensancha ningún campo respecto a lo declarado (hoy las filas resuelven a 10, 10, 3 y 8)
- [ ] #3 Los cinco importes (baseAmount, discountAmount, taxRate, netAmount, grossAmount) forman su propio grupo titulado, coherente con BR-BILLER-003
- [ ] #4 Los títulos de grupo están traducidos en frontend/public/i18n/biller/es.json y en.json, y ninguno colisiona con la etiqueta de un campo del módulo
- [ ] #5 Una regeneración limpia reproduce el maquetado byte a byte: no queda ninguna edición a mano en transit-form.component.ts
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Grupos (4), cada fila cierra en 12 exacto (spans explícitos, sin depender de applyAutoExpand):
- identification (externalId=4, deviceId=4, customerId=4) fila única 12
- classification (eventType=3, businessLine=3, occurredAt=6) fila única 12
- details (description=12, entry=12, route=12) tres filas de un campo
- amounts (baseAmount=4, discountAmount=4, taxRate=4 | netAmount=6, grossAmount=6) BR-BILLER-003, dos filas de 12
detailSort global contiguo por grupo (10..140). Editar YAML, añadir traducciones es/en, pnpm cli:build + generate --force, revisar git status (icons/navigation), catalyst origin list, test, code-review con checklist de conformidad (Medium direct).
<!-- SECTION:PLAN:END -->
