---
id: T-73
title: Maquetar el formulario de dispositivo desde el esquema
status: Queued
assignee: []
created_date: '2026-09-13 22:29'
updated_date: '2026-09-13 22:30'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:biller'
milestone: m-5
dependencies: []
references:
  - T-39
  - T-51
  - T-42
priority: medium
type: enhancement
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Maquetar el formulario de dispositivo igual que T-39 (cliente) y T-51 (tarifa): el maquetado se declara en el esquema y se regenera, nunca se edita a mano el componente generado.

Problema: `cliter/biller/device.aurora.yaml` no declara ningún `widget.span` ni `detailSort` (solo dos `widget.type: search-select`), así que todos los anchos salen del fallback `getDefaultSpan` y las filas quedan desiguales.

Evidencia (medida en `frontend/src/app/domains/admin/apps/biller/device/features/device-form.component.ts`, 11 campos visibles): customerId 4, code 6, tariffId 4, feeMode 3, serialNumber 6, licensePlate 4, status 3, deliveredAt 3, deregisteredAt 3, payPerUseFrom 3, payPerUseTo 12. Las filas resuelven a 10, 7, 10, 12 y 12: cuatro filas incompletas y un `payPerUseTo` que `applyAutoExpand` ensanchó de 3 a 12 por ser el último campo de una fila incompleta. Verifica estas cifras leyendo el componente antes de cambiar nada; no las des por buenas.

Decisión de diseño que debes TOMAR, no asumir: son 11 campos visibles, por encima del umbral de 10 que la skill marca como estrés visual, así que `widget.group` puede estar justificado aquí — al contrario que en la tarifa (T-51, 7 campos, sin grupos). Decide con la skill `frontend/.claude/skills/catalyst-form-composer-auditor/SKILL.md` en la mano y razona el resultado en el cuerpo de la PR. No copies los cinco grupos del formulario de cliente solo porque existan.

Dos restricciones de dominio que atan cualquier diseño:
- `deliveredAt` es el aniversario de la cuota anual (BR-BILLER-001), no una fecha administrativa más: no debe quedar perdido entre `deregisteredAt` y las fechas de pay-per-use.
- `feeMode` es el discriminador que activa la ventana `payPerUseFrom`/`payPerUseTo`: el lector debe ver el discriminador antes que su ventana.

Dos reglas mecánicas que T-39 midió:
1. `applyAutoExpand` (`packages/cli/src/generator/domain/property-width.ts`) corre POR CONTENEDOR — cada `widget.group`, o el formulario entero si no hay ninguno — y ensancha el último campo de una fila final incompleta. Los spans que suman múltiplo exacto de 12 por contenedor sobreviven literales.
2. Si declaras grupos, la clave del título es `t('biller.device.<PascalCase(group)>')`, el mismo espacio de claves que las etiquetas de campo: un grupo llamado `code` o `status` reutilizaría la etiqueta de un campo. Añade las claves a mano en `frontend/public/i18n/biller/{es,en}.json`; el generador todavía no las siembra (T-42).

Regenera con el CLI del propio slot, en dos pasos y en este orden:

    pnpm cli:build
    node packages/cli/bin/run.js generate front module --name=biller/device --force

El build no es opcional: el aprovisionamiento borra `packages/cli/dist` en cada adquisición, así que `bin/run.js` falla hasta que construyas. `--force` es obligatorio o la regeneración es un no-op silencioso. No uses el binario global `catalyst`: resuelve al checkout principal. Ambos comandos están concedidos a este carril (T-48); si alguno se deniega o el build falla, eso es un hallazgo real: para y reporta `status: needs-guidance` con la salida exacta.

Después audita el código de salida, mira `git status` por si cambiaron `biller-icons.providers.ts` o `biller.navigation.ts` (una regeneración parcial los reescribe en silencio, sin `.origin`; revértelos si cambiaron) y ejecuta `catalyst origin list` para ver qué se negó a sobrescribir el generador.

Hecho cuando: el maquetado vive en el esquema, la regeneración limpia lo reproduce y ninguna fila queda incompleta.

Test command: pnpm --filter aurora-front test

Files to touch:
- cliter/biller/device.aurora.yaml
- frontend/public/i18n/biller/es.json
- frontend/public/i18n/biller/en.json
- frontend/src/app/domains/admin/apps/biller/device/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 device.aurora.yaml declara el maquetado con widget.span y detailSort en cada campo visible; se declaran grupos solo si el cuerpo de la PR lo justifica con la skill catalyst-form-composer-auditor
- [ ] #2 Los spans de cada contenedor de maquetado suman un multiplo exacto de 12, de modo que applyAutoExpand no ensancha ningun campo; en particular payPerUseTo deja de salir a 12
- [ ] #3 Ningun campo queda solo en una fila que su propio span deja mayoritariamente vacia
- [ ] #4 El orden declarado situa feeMode antes de la ventana payPerUseFrom/payPerUseTo, y deliveredAt no queda perdido entre las demas fechas (BR-BILLER-001)
- [ ] #5 Si se declaran grupos, sus titulos estan traducidos en es.json y en.json bajo el scope biller y no colisionan con ninguna etiqueta de campo
- [ ] #6 Todos los spans de device-form.component.ts proceden de la regeneracion, no de una edicion a mano: una regeneracion limpia reproduce el maquetado sin diferencias
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
