---
id: T-372
title: >-
  Catálogo de destinos de ficheros en tools con adaptador SFTP para el archivo
  de facturas
status: Done
assignee: []
created_date: '2026-11-05T20:23:00Z'
updated_date: '2026-11-09T21:44:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:tools
  - bc:business-partner-portal
  - bc:acme
milestone: m-32
dependencies: []
priority: medium
type: feature
ordinal: 244001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el archivo externo de facturas depende de una configuración SFTP en custom fields de cada legal entity (solo ACME). Un custom field no puede referenciar otra entidad, las credenciales se repiten si varias sociedades comparten servidor, y no hay forma de archivar en Azure, AWS o Google.

Evidencia: backend/src/@app/acme/sftp/shared/types/acme-sftp-custom-field.constants.ts (grupo de custom fields en BusinessPartnerPortalLegalEntity); acme-sftp.client.ts:60 escribe directo, sin temporal + rename. Precedente: tools/mailbox (proveedor + secreto JSON cifrado + descriptor) y mailboxId en legal-entity.aurora.yaml.

Hecho cuando: tools ofrece un catálogo de almacenamiento de ficheros (file-storage) solo de escritura con adaptador SFTP, la legal entity lo referencia con archiveFileStorageId e ACME archiva a través de él sin custom fields SFTP. Change OpenSpec: por crear en /opsx:propose.

Artefactos nuevos permitidos: el catálogo tools/file-storage (nombre cerrado con el propietario el 2026-11-08), su port técnico TOOLS_FILE_STORAGE_WRITER de escritura y sus descriptores de proveedor. Nombre y lugar exactos se cierran en /opsx:explore con el propietario, por la puerta de artefactos arquitectónicos.

Test command: pnpm --filter aurora-back test src/@app/tools/

Files to touch:
- openspec/changes/
- blueprint/tools/
- blueprint/business-partner-portal/legal-entity.aurora.yaml
- backend/src/@app/tools/
- backend/src/@bridges/tools/
- backend/src/@aurora/modules/
- backend/src/@app/business-partner-portal/legal-entity/
- backend/src/@app/business-partner-portal/shared/purchase-invoice-archiving/
- backend/src/@app/acme/sftp/
- backend/src/@bridges/acme/purchase-invoice-archiving/
- frontend/src/app/domains/admin/apps/tools/
- frontend/src/app/domains/admin/apps/business-partner-portal/legal-entity/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 tools expone un catálogo de almacenamiento de ficheros (tools/file-storage) con proveedor (solo SFTP; cada proveedor nuevo entra en el enum en el mismo cambio que su adaptador), un secreto JSON cifrado validado por el descriptor del proveedor y un estado; ninguna lectura devuelve el secreto
- [x] #2 El port técnico es solo de escritura (write y testConnection): ruta relativa, completo o ausente, onConflict explícito, contenido como stream y errores CONFIGURATION, TRANSPORT o CONFLICT; testConnection nunca borra
- [x] #3 El adaptador SFTP implementa el port con escritura a nombre temporal y rename, y exige hostKeyFingerprint; solo se implementa SFTP
- [x] #4 La legal entity declara archiveFileStorageId: FK real, nullable, onDelete restrict, sin índice único; con NULL el archivo falla como configuración incompleta (BR-BPP-PURCHASE-INVOICE-HEADER-058 caso 5)
- [x] #5 ACME archiva a través del almacenamiento de ficheros enlazado; su configuración SFTP en custom fields se migra a un almacenamiento de ficheros y el grupo de custom fields se retira
- [x] #6 La decisión sobre credenciales ambientales (rol IAM, managed identity) queda resuelta en el design.md
- [x] #7 Procesos y reglas de negocio de tools revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #8 Procesos y reglas de negocio de business-partner-portal revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #9 Procesos y reglas de negocio de acme revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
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
Acuerdos de la exploración previa (2026-11-05), entrada para /opsx:explore:

1. Dos ports: el de negocio existente (IBusinessPartnerPortalPurchaseInvoiceArchiver, «archiva esta factura») no cambia; uno técnico nuevo en tools («escribe este fichero en el destino D»), con un adaptador por proveedor. Las reglas de ruta del cliente (acme-build-archive-remote-path.function.ts) se quedan en ACME.
2. Propósito: archivo externo, solo escritura. Leer y mostrar ficheros es de storage-account (URL firmada); SFTP no puede dar una URL directa al navegador.
3. Contrato del port técnico: ruta relativa (el destino guarda la raíz); sin operaciones de carpetas; completo o ausente; onConflict 'fail' | 'overwrite'; contenido como stream; respuesta { path, providerRef? }; errores CONFIGURATION | TRANSPORT | CONFLICT; testConnection escribe una prueba y nunca borra; las credenciales no cruzan el port.
4. Forma de mailbox: un secreto JSON cifrado por destino, con forma por proveedor, validado por parse del descriptor y plantilla servida por get-secret-template. Se prefiere JSON a campos YAML: la variación vive en el adaptador y un proveedor nuevo no pide migración. Coste aceptado: host o bucket no visibles ni filtrables sin descifrar.
5. Plantillas (ubicación + credential con type discriminador; un solo type implementado por proveedor):
- SFTP: host, port 22, basePath, hostKeyFingerprint (obligatorio), credential PASSWORD (username, password) | PRIVATE_KEY (username, privateKey, passphrase)
- AZURE_BLOB: accountName, container, prefix, credential SHARED_KEY (accountKey) | SAS (sasToken) | SERVICE_PRINCIPAL (tenantId, clientId, clientSecret); sin cadena de conexión
- AWS_S3: region, bucket, prefix, credential ACCESS_KEY (accessKeyId, secretAccessKey)
- GOOGLE_CLOUD_STORAGE: bucket, prefix, credential SERVICE_ACCOUNT_KEY (JSON completo; parse comprueba client_email y private_key)
6. Enlace: archiveFileDestinationId en legal-entity (FK real permitida por HR-BRIDGES-004 E4: tools es BC del núcleo). Se descarta el custom field (ningún tipo referencia otra entidad) y una tabla de asignaciones (YAGNI).

Pregunta abierta: credenciales ambientales como un credential.type más, o siempre explícitas. Riesgo: un administrador podría apuntar a cualquier bucket que alcance la identidad del servidor.

Referencia: S3 conditional writes (If-None-Match: *) https://docs.aws.amazon.com/AmazonS3/latest/userguide/conditional-writes.html

## Registro de ejecución

- **Modo:** supervisada — Complex con decisiones del propietario en sesión (nombre del módulo, proveedores, credenciales, timeout)
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 3 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #665
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-08T18:23:00Z

---

2026-11-08 decisión del propietario en opsx explore. El enum de proveedores lleva solo SFTP. Razón. Un proveedor sin adaptador permite dar de alta un destino que nunca escribe y el fallo aparece tarde, al archivar. Cada proveedor entra en el enum en el mismo cambio que su adaptador. Las plantillas de AZURE_BLOB, AWS_S3 y GOOGLE_CLOUD_STORAGE quedan en el design.md. Criterio 1 editado.

---

created: 2026-11-08T18:32:00Z

---

2026-11-08 decisión del propietario en opsx propose. Con archiveFileDestinationId a NULL el archivo no se omite. El adaptador de ACME falla como configuración incompleta y se mantienen ARCHIVE_FAILED y el aviso INCOMPLETE_LEGAL_ENTITY_CONFIGURATION, caso 5 de BR-BPP-PURCHASE-INVOICE-HEADER-058. Razón. El port de negocio es intercambiable y el portal no debe suponer que todo adaptador usa destinos de ficheros, y un archivo omitido en silencio es un fallo que nadie ve. Criterio 4 editado.

---

created: 2026-11-08T21:21:00Z

---

2026-11-08 decisión del propietario en opsx apply. El módulo se llama tools/file-storage, agregado ToolsFileStorage, port TOOLS_FILE_STORAGE_WRITER, FK archiveFileStorageId, change add-tools-file-storage. Sustituye a file-destination. Se descartó block storage porque en Google y Azure nombra los discos de máquina virtual, no los ficheros. Descripción y criterios 1, 4 y 5 actualizados.

---

created: 2026-11-09T09:37:00Z

---

Evidencia de cierre (PR #665).
AC1: blueprint/tools/file-storage.aurora.yaml (enum solo SFTP, secret encrypted, status readOnly); tools-file-storage-resolve-secret.function.ts; e2e test/acceptance/tools/file-storage-catalog.e2e-spec.ts (lectura sin secreto; where y order sobre el secreto rechazados).
AC2: backend/src/@bridges/tools/file-storage/ports (write y testConnection); ToolsFileStorageWriterService valida la ruta relativa antes de conectar; FileStorageError con kind CONFIGURATION, TRANSPORT o CONFLICT; la sonda de testConnection no se borra (design D5).
AC3: backend/src/@aurora/modules/file-storage/sftp/sftp-write.ts (temporal + rename o posixRename), sftp-secret.ts (hostKeyFingerprint obligatorio), sftp-connection.ts (hostVerifier antes de la autenticación). Añadido por decisión del propietario: timeout de inactividad timeoutSeconds, 20 por defecto.
AC4: migración 20261108212533_add-tools-file-storage (FK ON DELETE RESTRICT, nullable, sin índice único); el adaptador de ACME devuelve CONFIGURATION_INCOMPLETE con el enlace a NULL (spec del adaptador; cita BR-BPP-PURCHASE-INVOICE-HEADER-058).
AC5: acme-purchase-invoice-archiver.adapter.ts escribe por TOOLS_FILE_STORAGE_WRITER; @app/acme/sftp/ y su seeder borrados; migración manual descrita en el PR.
AC6: design.md D1: credenciales ambientales rechazadas, con el punto de entrada AMBIENT documentado.
AC7 a AC9: /business-rules:check y /processes:check (tarea 12.4): sin cambios en procesos; BR-BPP-PURCHASE-INVOICE-HEADER-058 se mantiene; tres reglas nuevas BR-TOOLS-FILE-STORAGE se crean con /business-rules:promote tras el archivo (tarea 13.2). br:validate: 0 errores, 0 avisos.
DoD: tests backend afectados 3651 pasan, e2e 21, cli:test 5070; Prettier y hr:lint-barrels sin violaciones; build 0 errores.

---

created: 2026-11-09T10:19:00Z

---

PR mergeado: tarea completada.

---

created: 2026-11-09T21:31:00Z

---

Done escrito a mano revertido a In Progress: la rama task/T-372 existe pero GitHub no reporta su PR como mergeada (estado: OPEN).

---

created: 2026-11-09T21:44:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
