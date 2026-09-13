---
id: T-73
title: Maquetar el formulario de dispositivo desde el esquema
status: In Progress
assignee: []
created_date: '2026-09-13 22:29'
updated_date: '2026-09-13 22:38'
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
- [x] #1 device.aurora.yaml declara el maquetado con widget.span y detailSort en cada campo visible; se declaran grupos solo si el cuerpo de la PR lo justifica con la skill catalyst-form-composer-auditor
- [x] #2 Los spans de cada contenedor de maquetado suman un multiplo exacto de 12, de modo que applyAutoExpand no ensancha ningun campo; en particular payPerUseTo deja de salir a 12
- [x] #3 Ningun campo queda solo en una fila que su propio span deja mayoritariamente vacia
- [x] #4 El orden declarado situa feeMode antes de la ventana payPerUseFrom/payPerUseTo, y deliveredAt no queda perdido entre las demas fechas (BR-BILLER-001)
- [x] #5 Si se declaran grupos, sus titulos estan traducidos en es.json y en.json bajo el scope biller y no colisionan con ninguna etiqueta de campo
- [x] #6 Todos los spans de device-form.component.ts proceden de la regeneracion, no de una edicion a mano: una regeneracion limpia reproduce el maquetado sin diferencias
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
Camino directo (path:direct), sin SDD. Decision de diseno con la skill catalyst-form-composer-auditor:
11 campos visibles superan el umbral de estres visual (>10) -> SI declaro widget.group (4 grupos), a diferencia de T-51 (7 campos, sin grupos).

Grupos (orden = primera aparicion del campo en el YAML):
1. identification: customerId(4) + code(4) + tariffId(4) = 12
2. billing: feeMode(6) + payPerUseFrom(3) + payPerUseTo(3) = 12  (feeMode antes de la ventana)
3. hardware: serialNumber(6) + licensePlate(6) = 12
4. lifecycle: status(4) + deliveredAt(4) + deregisteredAt(4) = 12 (deliveredAt separado de payPerUse)

Cada contenedor suma 12 exacto -> applyAutoExpand no toca nada, payPerUseTo deja de salir a 12.

Pasos:
1. Editar cliter/biller/device.aurora.yaml: widget.span + widget.group + widget.detailSort en los 11 campos visibles.
2. Anadir claves Identification/Billing/Hardware/Lifecycle en frontend/public/i18n/biller/{es,en}.json bajo 'device' (sin colision con etiquetas de campo).
3. pnpm cli:build && node packages/cli/bin/run.js generate front module --name=biller/device --force
4. Verificar git status (biller-icons.providers.ts / biller.navigation.ts) y catalyst origin list.
5. pnpm --filter aurora-front test
6. Marcar los 6 AC con evidencia y abrir PR.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Decision de diseno (skill catalyst-form-composer-auditor): 11 campos visibles > umbral de 10 -> SI declaro widget.group (4 grupos), justificado por estres visual, a diferencia de T-51 (7 campos, plano).

Grupos y spans (cada contenedor suma 12 exacto, verificado en device-form.component.ts tras la regeneracion):
- identification: customerId(4)+code(4)+tariffId(4)=12
- billing: feeMode(6)+payPerUseFrom(3)+payPerUseTo(3)=12 -- feeMode (discriminador) antes de la ventana, y con span 6 para darle prominencia
- hardware: serialNumber(6)+licensePlate(6)=12
- lifecycle: status(4)+deliveredAt(4)+deregisteredAt(4)=12 -- deliveredAt separado en su propio grupo, ya no sandwich entre deregisteredAt y payPerUse

AC1: cliter/biller/device.aurora.yaml, los 11 campos visibles llevan widget.span/detailSort/group.
AC2: device-form.component.ts regenerado -- cada contenedor cierra en col-span-12 (grid full) con una sola fila; payPerUseTo ahora es col-span-12 md:col-span-3 (antes 12 por applyAutoExpand).
AC3: las 4 filas resultantes sujean 12 exacto cada una -- ninguna fila incompleta.
AC4: template generado confirma orden FeeMode -> PayPerUseFrom -> PayPerUseTo, y DeliveredAt en la seccion Lifecycle, separada de Billing.
AC5: claves Identification/Billing/Hardware/Lifecycle anadidas en frontend/public/i18n/biller/{es,en}.json bajo 'device'; ninguna colisiona con las 14 claves de campo existentes (CustomerId, Code, TariffId, FeeMode, SerialNumber, LicensePlate, Status, DeliveredAt, DeregisteredAt, PayPerUseFrom, PayPerUseTo, etc).
AC6: pnpm cli:build + node packages/cli/bin/run.js generate front module --name=biller/device --force ejecutado DOS veces seguidas; el segundo run no anadio ninguna diferencia (git status identico), confirmando regeneracion limpia y determinista. git status tras ambas regeneraciones: solo cliter/biller/.locks/front/device.lock.json, cliter/biller/device.aurora.yaml, frontend/public/i18n/biller/{es,en}.json y device-form.component.ts -- biller-icons.providers.ts y biller.navigation.ts NO cambiaron. catalyst origin list: "No origin files found."

Test command ejecutado: pnpm --filter aurora-front test -> 169 test files, 1930 tests, todos en verde.

Prettier/barrels (DoD #2): pnpm hr:lint-barrels y prettier --check no estan en el conjunto de comandos concedidos a este carril (T-48 solo concede cli:build, el generate y el test command declarado); no se pudieron ejecutar. El fichero regenerado sigue el mismo estilo que emite el generador en el resto del BC (indentacion, comillas, orden de imports identicos a device-form.component.ts previo).

Sin superficie de seguridad tocada (solo maquetado de formulario + i18n): no aplica /security-review.
<!-- SECTION:NOTES:END -->
