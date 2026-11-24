---
id: T-168
title: Archivar en el SFTP de cada sociedad las facturas enviadas a SAP
status: Done
assignee: []
created_date: '2026-09-18 21:17'
updated_date: '2026-10-21 11:45'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:iag7'
milestone: m-20
dependencies:
  - T-159
  - T-141
  - T-132
  - T-144
  - T-129
  - T-163
  - T-179
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: medium
type: feature
ordinal: 46001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el PRD IAG7 (F15) archiva cada factura en el SFTP de su sociedad tras la confirmación del envío a SAP, con la estructura año, mes, proveedor, sociedad y un nivel opcional por forma de pago. La frase del PRD sobre liberar la base de datos operativa queda fuera de alcance: el archivado copia, no borra.
Evidencia: PRD IAG7 F15; ningún cliente SFTP existe en el repositorio.
Decisión del propietario (2026-09-21): la configuración SFTP de cada sociedad (host, puerto, ruta base, usuario y contraseña) son campos personalizados de legal-entity, no secretos key-value ni columnas de legal_entity. Así aparecen en la ficha estándar sin editar pantallas. La contraseña usa el tipo ENCRYPTED de T-179.
Decisión del propietario (2026-10-21): el archivado es un flujo del portal con un puerto de archivado, igual que el envío de T-159 (revierte la decisión anterior «sin puerto de archivado»). Medido: el flujo de envío vive en @app/business-partner-portal, y un manejador en @app/iag7 necesitaba unos cuatro puertos hacia el portal y una pantalla propia para la prueba de conexión. El portal escucha su evento de envío confirmado, encola un job de BullMQ, lee el fichero del supplier-document, llama al puerto BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVER, mueve la factura a ARCHIVED, traza y avisa. El adaptador vacío del producto declara el archivado desactivado: no encola nada, la factura se queda en SENT_TO_SAP y la ficha de la sociedad no muestra la prueba de conexión. El adaptador SFTP vive en @bridges/iag7, calcula la ruta y lee los campos personalizados.
Decisión del propietario (2026-10-21): la ruta usa códigos de SAP: proveedor = externalId del business partner, sociedad = externalId de la sociedad, forma de pago = code de la forma de pago (sin nivel si falta).
Decisión del propietario (2026-10-21): iag7 siembra el grupo y las definiciones con un puerto nuevo TOOLS_CUSTOM_FIELD_SEEDER, hermano de TOOLS_KEY_VALUE_SEEDER, con ids literales y puerta por grupo: si el grupo existe, no escribe nada.
Hecho cuando: con el adaptador SFTP enlazado, una factura con envío confirmado se sube a su ruta en el SFTP de su sociedad y pasa al estado de categoría archivado; con el adaptador vacío, nada cambia.

Va supervisada: añade una dependencia de SFTP (ssh2-sftp-client) a backend/package.json.

Test command: pnpm --filter aurora-back test iag7

Files to touch:
- backend/src/@app/iag7/
- backend/src/@bridges/iag7/
- backend/src/@app/business-partner-portal/
- backend/src/@bridges/business-partner-portal/
- backend/src/@api/business-partner-portal/
- backend/src/@app/tools/
- backend/src/@bridges/tools/
- backend/src/@config/
- blueprint/business-partner-portal/legal-entity.aurora.yaml
- blueprint/business-partner-portal/purchase-invoice-trace.aurora.yaml
- frontend/src/app/domains/admin/apps/business-partner-portal/legal-entity/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La ruta es año/mes/proveedor/sociedad, con el nivel de forma de pago solo cuando el dato existe, con tests de ambos casos
- [x] #2 Un fallo del SFTP deja la factura en enviada, reintenta en cola y no pierde el fichero
- [x] #3 Una sociedad sin SFTP configurado o con credenciales inválidas emite el aviso configuración de sociedad incompleta
- [x] #4 El archivado queda en la traza de la factura
- [x] #5 /security-review ejecutado en contexto fresco y sus hallazgos confirmados corregidos
- [x] #6 El archivado no borra nada: el fichero del Storage y las filas de la factura se conservan (decisión del propietario del 2026-09-18: la liberación de la base de datos operativa del PRD queda fuera de alcance)
- [x] #7 El administrador puede probar la conexión al SFTP de una sociedad y ve el resultado
- [x] #8 La configuración SFTP de cada sociedad son campos personalizados de legal-entity (legal-entity declara hasCustomFields: true); el módulo iag7 siembra su grupo y sus definiciones asociados a BusinessPartnerPortalLegalEntity, y la contraseña es una definición ENCRYPTED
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
2026-10-21 — Decisiones del propietario tras el juicio (ronda 1): (1) una prueba de conexión correcta vuelve a encolar las facturas de la sociedad en SENT_TO_SAP, y el backoff por defecto del archivado pasa a 60 s; (2) el aviso de configuración incompleta se envía una vez por sociedad y día (clave con caducidad en Redis, borrada por una prueba correcta); (3) la huella de la clave del servidor es obligatoria (sexto campo sftpHostKeyFingerprint). Aprobadas las 8 correcciones verificadas del juicio.

## Registro de ejecución

- **Modo:** supervisada — añade una dependencia de SFTP a backend/package.json y toca decisiones de diseño del propietario
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 7 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #512
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-21 08:39
---
2026-10-21 — Decisiones del propietario al arrancar la tarea: (1) puerto de archivado del portal con adaptador vacío que desactiva el archivado, en lugar de un manejador en @app/iag7; (2) ruta con códigos de SAP; (3) puerto TOOLS_CUSTOM_FIELD_SEEDER para sembrar el grupo SFTP. Descripción y ficheros a tocar actualizados.
---

created: 2026-10-21 10:24
---
2026-10-21 — Evidencia de los criterios (rama task/T-168):
#1 iag7-build-archive-remote-path.function.ts construye base/AAAA/MM/proveedor/sociedad[/forma de pago]/fichero con códigos de SAP; su spec cubre el nivel con forma de pago y sin ella (null, vacío, en blanco).
#2 El worker relanza CONNECTION_FAILED/UPLOAD_FAILED para que BullMQ reintente (5 intentos, backoff exponencial desde 60 s); la factura solo se mueve tras una subida confirmada; una prueba de conexión correcta vuelve a encolar las facturas en SENT_TO_SAP.
#3 CONFIGURATION_INCOMPLETE, INVALID_CREDENTIALS y HOST_KEY_MISMATCH envían INCOMPLETE_LEGAL_ENTITY_CONFIGURATION, una vez por sociedad y día (SET NX EX en Redis, medido contra el Redis local: 1, 0, TTL 86400, 1 tras DEL).
#4 Traza ARCHIVED (remotePath) en la transacción del movimiento a ARCHIVED; ARCHIVE_FAILED en el fallo final y en el fallo de encolado.
#5 /security-review en contexto fresco: ningún hallazgo con confianza ≥ 8; la verificación de la clave del servidor se añadió antes, por decisión del propietario.
#6 Ningún borrado: el payload solo lee el fichero del supplier-document; el cliente SFTP solo hace mkdir/put (la prueba de conexión borra únicamente su fichero de sondeo).
#7 Mutación test-archive-connection + botón «Probar conexión de archivado» en la ficha de la sociedad (solo con archivado activo y en edición), con el motivo del fallo en un toast.
#8 legal-entity.aurora.yaml declara hasCustomFields: true (tabla satélite + migración 20261021085426); la ficha regenerada captura los campos; iag7 siembra el grupo y 6 definiciones (contraseña ENCRYPTED, huella obligatoria para archivar) con TOOLS_CUSTOM_FIELD_SEEDER, que el paquete tools ya lleva.
DoD: pnpm --filter aurora-back test iag7 … 36 ficheros / 436 tests verdes; pnpm cli:test 4921 verdes; pnpm test:packager 363 verdes; ng build y tsc limpios; Prettier limpio en el diff; hr:lint-barrels sin violaciones nuevas bloqueantes (las líneas [generado] HR-BARRELS-005 del módulo siguen el patrón ya existente en main).
Juicio: dos jueces ciegos + /code-review medium; 2 rondas de corrección; JUDGMENT: APPROVED.
---

created: 2026-10-21 11:45
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
