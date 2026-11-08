---
id: T-372
title: >-
  Catálogo de destinos de ficheros en tools con adaptador SFTP para el archivo
  de facturas
status: In Progress
assignee: []
created_date: '2026-11-05T20:23:00Z'
updated_date: '2026-11-08T21:21:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:tools
  - bc:business-partner-portal
  - bc:iag7
milestone: m-32
dependencies: []
priority: medium
type: feature
ordinal: 244001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el archivo externo de facturas depende de una configuración SFTP en custom fields de cada legal entity (solo IAG7). Un custom field no puede referenciar otra entidad, las credenciales se repiten si varias sociedades comparten servidor, y no hay forma de archivar en Azure, AWS o Google.

Evidencia: backend/src/@app/iag7/sftp/shared/types/iag7-sftp-custom-field.constants.ts (grupo de custom fields en BusinessPartnerPortalLegalEntity); iag7-sftp.client.ts:60 escribe directo, sin temporal + rename. Precedente: tools/mailbox (proveedor + secreto JSON cifrado + descriptor) y mailboxId en legal-entity.aurora.yaml.

Hecho cuando: tools ofrece un catálogo de almacenamiento de ficheros (file-storage) solo de escritura con adaptador SFTP, la legal entity lo referencia con archiveFileStorageId e IAG7 archiva a través de él sin custom fields SFTP. Change OpenSpec: por crear en /opsx:propose.

Artefactos nuevos permitidos: el catálogo tools/file-storage (nombre cerrado con el propietario el 2026-11-08), su port técnico TOOLS_FILE_STORAGE_WRITER de escritura y sus descriptores de proveedor. Nombre y lugar exactos se cierran en /opsx:explore con el propietario, por la puerta de artefactos arquitectónicos.

Test command: pnpm --filter aurora-back test src/@app/tools/

Files to touch:
- openspec/changes/
- cliter/tools/
- cliter/business-partner-portal/legal-entity.aurora.yaml
- backend/src/@app/tools/
- backend/src/@bridges/tools/
- backend/src/@aurora/modules/
- backend/src/@app/business-partner-portal/legal-entity/
- backend/src/@app/business-partner-portal/shared/purchase-invoice-archiving/
- backend/src/@app/iag7/sftp/
- backend/src/@bridges/iag7/purchase-invoice-archiving/
- frontend/src/app/domains/admin/apps/tools/
- frontend/src/app/domains/admin/apps/business-partner-portal/legal-entity/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 tools expone un catálogo de almacenamiento de ficheros (tools/file-storage) con proveedor (solo SFTP; cada proveedor nuevo entra en el enum en el mismo cambio que su adaptador), un secreto JSON cifrado validado por el descriptor del proveedor y un estado; ninguna lectura devuelve el secreto
- [ ] #2 El port técnico es solo de escritura (write y testConnection): ruta relativa, completo o ausente, onConflict explícito, contenido como stream y errores CONFIGURATION, TRANSPORT o CONFLICT; testConnection nunca borra
- [ ] #3 El adaptador SFTP implementa el port con escritura a nombre temporal y rename, y exige hostKeyFingerprint; solo se implementa SFTP
- [ ] #4 La legal entity declara archiveFileStorageId: FK real, nullable, onDelete restrict, sin índice único; con NULL el archivo falla como configuración incompleta (BR-BPP-PURCHASE-INVOICE-HEADER-058 caso 5)
- [ ] #5 IAG7 archiva a través del almacenamiento de ficheros enlazado; su configuración SFTP en custom fields se migra a un almacenamiento de ficheros y el grupo de custom fields se retira
- [ ] #6 La decisión sobre credenciales ambientales (rol IAM, managed identity) queda resuelta en el design.md
- [ ] #7 Procesos y reglas de negocio de tools revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [ ] #8 Procesos y reglas de negocio de business-partner-portal revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [ ] #9 Procesos y reglas de negocio de iag7 revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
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
Acuerdos de la exploración previa (2026-11-05), entrada para /opsx:explore:

1. Dos ports: el de negocio existente (IBusinessPartnerPortalPurchaseInvoiceArchiver, «archiva esta factura») no cambia; uno técnico nuevo en tools («escribe este fichero en el destino D»), con un adaptador por proveedor. Las reglas de ruta del cliente (iag7-build-archive-remote-path.function.ts) se quedan en IAG7.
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
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-08T18:23:00Z

---

2026-11-08 decisión del propietario en opsx explore. El enum de proveedores lleva solo SFTP. Razón. Un proveedor sin adaptador permite dar de alta un destino que nunca escribe y el fallo aparece tarde, al archivar. Cada proveedor entra en el enum en el mismo cambio que su adaptador. Las plantillas de AZURE_BLOB, AWS_S3 y GOOGLE_CLOUD_STORAGE quedan en el design.md. Criterio 1 editado.

---

created: 2026-11-08T18:32:00Z

---

2026-11-08 decisión del propietario en opsx propose. Con archiveFileDestinationId a NULL el archivo no se omite. El adaptador de IAG7 falla como configuración incompleta y se mantienen ARCHIVE_FAILED y el aviso INCOMPLETE_LEGAL_ENTITY_CONFIGURATION, caso 5 de BR-BPP-PURCHASE-INVOICE-HEADER-058. Razón. El port de negocio es intercambiable y el portal no debe suponer que todo adaptador usa destinos de ficheros, y un archivo omitido en silencio es un fallo que nadie ve. Criterio 4 editado.

---

created: 2026-11-08T21:21:00Z

---

2026-11-08 decisión del propietario en opsx apply. El módulo se llama tools/file-storage, agregado ToolsFileStorage, port TOOLS_FILE_STORAGE_WRITER, FK archiveFileStorageId, change add-tools-file-storage. Sustituye a file-destination. Se descartó block storage porque en Google y Azure nombra los discos de máquina virtual, no los ficheros. Descripción y criterios 1, 4 y 5 actualizados.

---
<!-- COMMENTS:END -->
