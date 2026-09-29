---
id: T-145
title: >-
  Crear el puerto de OCR de facturas con el adaptador de Azure Document
  Intelligence
status: Done
assignee: []
created_date: '2026-09-18 20:46'
updated_date: '2026-09-29 18:09'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-15
dependencies: []
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: feature
ordinal: 23001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el PRD IAG7 (F4) lee las facturas con Azure Document Intelligence. El propietario decidió el 2026-09-18 que el OCR es producto y va con puerto y adaptadores: hoy Azure, mañana otro proveedor, sin tocar a los consumidores.
Evidencia: ningún cliente de OCR existe en backend/src ni en packages/; la skill catalyst-provider-composition fija el patrón de proveedor cableado a mano en @config.
Hecho cuando: un consumidor inyecta el puerto, le pasa un fichero y recibe un resultado normalizado sin ningún tipo de Azure.

Va supervisada: añade una dependencia a backend/package.json, que ningún carril puede tocar.
Artefactos nuevos permitidos: el puerto de OCR y su submódulo adaptador, siguiendo catalyst-provider-composition. Su lugar exacto se decide en /opsx:explore con el propietario.

Test command: pnpm --filter aurora-back test
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El resultado normalizado lleva clasificación con confianza, cabecera, líneas, impuestos leídos y la respuesta original completa
- [x] #2 El puerto acepta una lista de campos adicionales a capturar y devuelve solo los que encontró
- [x] #3 Ningún tipo ni import del SDK de Azure sale del submódulo adaptador ni entra en los barrels públicos
- [x] #4 El proveedor se cablea a mano en @config, sin conmutador por variable de entorno
- [x] #5 Las credenciales de Azure se leen como secreto y /security-review está ejecutado
- [x] #6 El adaptador tiene tests con respuestas que tienen la forma real de Azure, medida con facturas de prueba, y datos ficticios; ningún fichero de datos entra en el repo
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
Guarda de aislamiento del SDK (tarea 3.2): se expuso a proposito el submodulo azure en shared/index.ts y la spec business-partner-portal-azure-sdk-isolation fallo en el test del barrel shared; se restauro y volvio a verde (2 de 2).

Security review (AC5, tarea 11.1, 2026-09-29, contexto limpio sobre dee548470): sin vulnerabilidades confirmadas. Revisado: fuga de clave o endpoint en errores (solo nombres de variable, con tests en ambos sentidos), sin logs nuevos, rawResponse sin cabeceras, fixtures ficticios, solo se envian los bytes y queryFields, dependencia oficial de Microsoft con 3 transitivas con hash. Riesgo aceptado: un endpoint http enviaria la clave en claro, pero el valor solo lo fija el operador en el env cifrado con SOPS.

Evidencia de los criterios de aceptacion (rama task/T-145, commits dee548470, c4401673d y 3435a6e34). AC1: el resultado lleva classification, header, lines, taxes, extraFields, tables y rawResponse en backend/src/@app/business-partner-portal/shared/invoice-ocr/business-partner-portal-invoice-ocr.types.ts:56-65; el adaptador lo compone en backend/src/@app/business-partner-portal/azure/infrastructure/business-partner-portal-azure-invoice-ocr.service.ts:72-76; tests en su spec y en business-partner-portal-azure-map-invoice-result.function.spec.ts. AC2: lista generica de nombres, devuelve solo los que traen contenido, sin umbral y en el orden pedido; spec de la conversion lineas 200 y 213; mas de 20 campos falla antes de llamar a Azure (spec del servicio). AC3: el SDK solo se importa dentro de backend/src/@app/business-partner-portal/azure; la guarda backend/src/@app/business-partner-portal/business-partner-portal-azure-sdk-isolation.spec.ts:13 y :17 carga los barrels del BC con el SDK que lanza, y se vio fallar al exponer el adaptador. AC4: backend/src/@config/business-partner-portal/business-partner-portal.providers.ts con useClass fijo, sin leer el entorno; spec providers.spec.ts:39. AC5: credenciales desde variables de entorno cifradas con SOPS, con fallo en cerrado y sin valores en los mensajes (spec de credenciales); security review registrada en estas notas. AC6: todas las specs usan objetos en linea con la forma real medida y datos ficticios; ningun fichero de datos en el repo. Verificacion: 239 tests del BC en verde; judgment-day APROBADO con dos jueces ciegos.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #353

Cambio OpenSpec archivado el 2026-09-29 (PR 354). Pendiente de accion del propietario, tarea 13.1: anadir AZURE_DOCUMENT_INTELLIGENCE_ENDPOINT y AZURE_DOCUMENT_INTELLIGENCE_KEY al env cifrado de cada entorno; hasta entonces el despliegue de main falla en los e2e porque el adaptador falla en cerrado. El env local ya las tiene.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-29 18:06
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
