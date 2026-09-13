---
id: T-74
title: Pasar el formulario de servicio a dialog y componer su maquetado
status: In Progress
assignee: []
created_date: '2026-09-13 22:36'
updated_date: '2026-09-13 22:42'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:biller'
milestone: m-5
dependencies: []
references:
  - T-73
  - T-51
  - T-39
  - T-42
priority: medium
type: enhancement
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Pasar el formulario de servicio a modo dialog y componer su maquetado con la skill, declarando todo en el esquema y regenerando. Misma disciplina que T-39 (cliente), T-51 (tarifa) y T-73 (dispositivo): el maquetado vive en el YAML, nunca en una edición a mano del componente generado.

Problema: `cliter/biller/service.aurora.yaml` no declara `front.detailMode`, así que el módulo cae en `view` por defecto y abre una página entera para siete campos. Tampoco declara ningún `widget.span` ni `detailSort`, de modo que los anchos salen del fallback y las filas quedan desiguales.

Evidencia (medida en `frontend/src/app/domains/admin/apps/biller/service/features/service-form.component.ts`): requestId 6, customerId 4, deviceCode 6, serviceType 3, occurredAt 3, amount 4, discountAmount 8. Las filas resuelven a 10, 12 y 12: la primera deja dos columnas vacías, y `discountAmount` aparece ensanchado de 4 a 8 por `applyAutoExpand`, que ensancha el último campo de una fila incompleta. Verifica estas cifras leyendo el componente antes de cambiar nada.

Tensión que la PR debe resolver por escrito, no ignorar: la skill propone dialog para formularios de 5 campos o menos, y este tiene 7. El modo dialog es un requisito del encargo, no una propuesta a debatir; lo que la PR debe justificar es la composición que lo hace legible a 7 campos (anchura del dialog, filas y agrupación). Si la skill concluye que 7 campos no caben con holgura, dilo en la PR con su razonamiento en lugar de forzar el maquetado.

Cambio estructural medido, y es el riesgo principal de esta tarea. Un módulo en dialog no tiene componente de detalle: `o-auth/client` (dialog) contiene solo form, list, list-actions-cell e index, mientras que `service` (view) tiene además `service-detail.component.ts`, exportado en `features/index.ts` y cargado desde `frontend/src/app/domains/admin/apps/biller/biller.routes.ts`.

El componente de detalle SE BORRA. No es una comprobación condicional: el modo dialog no lo usa, y el encargo lo da por eliminado. El generador reconcilia las RUTAS por su cuenta (`code-writer.ts` retira las rutas de detalle que ya no espera, pero solo cuando su `loadComponent` apunta al detail component del propio módulo, `isOwnedDetailRoute`), y no consta que borre el fichero del disco ni su línea del barrel. Las tres referencias vivas hoy están medidas:

- `frontend/src/app/domains/admin/apps/biller/biller.routes.ts:124` — ruta `service/new`.
- `frontend/src/app/domains/admin/apps/biller/biller.routes.ts:130` — ruta `service/edit/:id`.
- `frontend/src/app/domains/admin/apps/biller/service/features/index.ts:5` — el export `ServiceDetailComponent`.

Al caer esas dos rutas, los imports de `serviceNewResolver` y `serviceDetailResolver` quedan sin uso en `biller.routes.ts`. El referente medido es `o-auth/client`, ya en dialog: en `o-auth.routes.ts` conserva una sola ruta, el listado con su `clientListResolver`, y no tiene `client/new` ni `client/edit/:id`.

La capa data-access NO se toca. `o-auth/client` conserva su `client.detail-config.ts` y su `client.resolvers.ts` estando en dialog, así que los equivalentes de `service` siguen donde están. El borrado se limita al componente, a su export y a las dos rutas.

Un componente huérfano compila y no rompe ningún test: si no lo miras, no te avisa nadie.

Reglas mecánicas que atan cualquier diseño:
1. `applyAutoExpand` (`packages/cli/src/generator/domain/property-width.ts`) corre POR CONTENEDOR. Los spans que suman múltiplo exacto de 12 por contenedor sobreviven literales.
2. `tab` se IGNORA en modo dialog, y la skill lo marca como violación. No declares ninguno.
3. La anchura del dialog no depende del número de campos: sale de `front.dialogWidth`, un token `sm`/`md`/`lg`/`xl`/`full`. Elígelo con la skill y razónalo.
4. Si declaras grupos, la clave del título es `t('biller.service.<PascalCase(group)>')`, el mismo espacio de claves que las etiquetas de campo. Añádelas a mano en `frontend/public/i18n/biller/{es,en}.json`; el generador todavía no las siembra (T-42).

Regenera con el CLI del propio slot, en dos pasos y en este orden:

    pnpm cli:build
    node packages/cli/bin/run.js generate front module --name=biller/service --force

El build no es opcional: el aprovisionamiento borra `packages/cli/dist` en cada adquisición, así que `bin/run.js` falla hasta que construyas. `--force` es obligatorio o la regeneración es un no-op silencioso. No uses el binario global `catalyst`: resuelve al checkout principal. Ambos comandos están concedidos a este carril (T-48); si alguno se deniega o el build falla, para y reporta `status: needs-guidance` con la salida exacta.

Después audita el código de salida, revisa `git status` por si cambiaron `biller-icons.providers.ts` o `biller.navigation.ts` (una regeneración parcial los reescribe en silencio, sin `.origin`; revértelos si cambiaron) y ejecuta `catalyst origin list` para ver qué se negó a sobrescribir el generador.

Hecho cuando: el alta y la edición de servicio abren en dialog desde el listado, el maquetado vive en el esquema y no queda ningún resto del modo view.

Test command: pnpm --filter aurora-front test

Files to touch:
- cliter/biller/service.aurora.yaml
- frontend/src/app/domains/admin/apps/biller/service/
- frontend/src/app/domains/admin/apps/biller/biller.routes.ts
- frontend/public/i18n/biller/es.json
- frontend/public/i18n/biller/en.json
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 service.aurora.yaml declara front.detailMode: dialog y un front.dialogWidth decidido con la skill catalyst-form-composer-auditor, razonado en el cuerpo de la PR
- [ ] #2 El maquetado se declara con widget.span y detailSort en cada campo visible; los spans de cada contenedor suman un multiplo exacto de 12, de modo que applyAutoExpand no ensancha nada (hoy la primera fila suma 10 y discountAmount sale a 8)
- [ ] #3 Ningun campo declara tab: la skill marca tab en modo dialog como violacion porque el dialog lo ignora
- [ ] #4 Si se declaran grupos, sus titulos estan traducidos en es.json y en.json bajo el scope biller y no colisionan con ninguna etiqueta de campo
- [ ] #5 Todos los spans de service-form.component.ts proceden de la regeneracion, no de una edicion a mano: una regeneracion limpia reproduce el maquetado sin diferencias
- [ ] #6 service-detail.component.ts se BORRA del disco, junto con su linea de export en features/index.ts; ninguna referencia al componente queda en el frontend
- [ ] #7 biller.routes.ts pierde las rutas service/new y service/edit/:id, y no queda ningun import sin usar de serviceNewResolver ni serviceDetailResolver
- [ ] #8 data-access NO se toca: service.detail-config.ts y service.resolvers.ts siguen existiendo, igual que en o-auth/client, que ya opera en dialog
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
