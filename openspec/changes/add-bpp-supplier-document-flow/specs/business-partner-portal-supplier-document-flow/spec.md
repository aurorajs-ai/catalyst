# business-partner-portal-supplier-document-flow Specification

## Purpose

Lógica de negocio del flujo documental de `supplier-document` (follow-up 2 de
`add-business-partner-portal-bc`): las tres transiciones manuales de estado
(validate/reject/recover) rellenando los scaffolds generados, y la subida de
ficheros de proveedor (`upload-files`) vía GraphQL `Upload` sobre el port de
`storage-account`. El pipeline OCR (`SENT_FOR_PROCESSING → … → LINKED`) queda
explícitamente fuera de alcance (nunca existió en legacy; producto nuevo).

## ADDED Requirements

### Requirement: Transición de validación restringida a origen UPLOADED

El sistema SHALL transicionar un `supplier-document` a `VALIDATED` solo cuando su
`status` actual es `UPLOADED`; cualquier otro origen produce `BadRequestException`
sin modificar el documento. Implementa BR-BPP-SUPPLIER-DOCUMENT-001.

#### Scenario: Validar desde UPLOADED
- **WHEN** se invoca `validate` sobre un documento en `UPLOADED`
- **THEN** el documento pasa a `VALIDATED`

#### Scenario: Validar desde cualquier otro estado
- **WHEN** se invoca `validate` sobre un documento que no está en `UPLOADED`
- **THEN** se lanza `BadRequestException` y el documento no cambia

### Requirement: Transición de rechazo restringida a estados rechazables

El sistema SHALL transicionar un `supplier-document` a `REJECTED` fijando
`rejectionNotes` solo cuando su `status` actual es uno de los rechazables
(`UPLOADED`, `VALIDATED`, `SENT_FOR_PROCESSING`, `PROCESSING`, `PROCESSED`,
`ERROR`); `LINKED` y `PENDING_UPLOAD` no son rechazables y producen
`BadRequestException`. Implementa la nueva regla del guard de rechazo.

#### Scenario: Rechazar desde un estado rechazable
- **WHEN** se invoca `reject` con `rejectionNotes` sobre un documento en un estado rechazable
- **THEN** el documento pasa a `REJECTED` y `rejectionNotes` queda fijado

#### Scenario: Rechazar desde un estado no rechazable
- **WHEN** se invoca `reject` sobre un documento en `LINKED` o `PENDING_UPLOAD`
- **THEN** se lanza `BadRequestException` y el documento no cambia

### Requirement: Transición de recuperación restringida a origen REJECTED

El sistema SHALL recuperar un `supplier-document` de `REJECTED` a `UPLOADED`
limpiando `rejectionNotes` a `null` en el mismo update atómico; cualquier otro
origen produce `BadRequestException` sin modificar el documento. Implementa
BR-BPP-SUPPLIER-DOCUMENT-002.

#### Scenario: Recuperar desde REJECTED limpia las notas
- **WHEN** se invoca `recover` sobre un documento en `REJECTED` con `rejectionNotes` no nulo
- **THEN** el documento pasa a `UPLOADED` y `rejectionNotes` queda a `null`

#### Scenario: Recuperar desde cualquier otro estado
- **WHEN** se invoca `recover` sobre un documento que no está en `REJECTED`
- **THEN** se lanza `BadRequestException` y el documento no cambia

### Requirement: Subida de ficheros de proveedor vía GraphQL Upload

El sistema SHALL aceptar la subida de ficheros de `supplier-document` por el
resolver GraphQL usando el escalar `Upload` (transporte ya cableado en el frontend
vía `UploadHttpLink`), persistir los ficheros mediante el port de
`storage-account`, y crear el `supplier-document` con `status: UPLOADED` y la
referencia del fichero guardado. No se añade Multer/`FilesInterceptor` al backend.

#### Scenario: Subir un fichero crea el documento en UPLOADED
- **WHEN** un usuario autorizado sube un fichero por la operación `upload-files`
- **THEN** el fichero queda persistido vía el port de storage y existe un `supplier-document` con `status: UPLOADED` referenciándolo

### Requirement: UI de subida y acciones de transición gateadas por permiso

El frontend SHALL proporcionar el diálogo de subida (reutilizando las primitivas
migradas `ProgressUploaderService` / módulo `file-upload`) y las acciones
`validate`/`reject`/`recover` en el listado de `supplier-document`, cada una
gateada por su permiso.

#### Scenario: Acciones visibles según permiso
- **WHEN** un usuario abre el listado de `supplier-document`
- **THEN** ve las acciones de subida y de transición para las que tiene permiso, y el build del frontend pasa
