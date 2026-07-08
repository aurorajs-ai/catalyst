# Tasks — add-bpp-supplier-document-flow

TDD activo (tier Complex). Runner: `pnpm --filter aurora-back test` (backend),
`pnpm --filter aurora-front build` (frontend). Código hand-written (guards de
transición, handler de upload) va precedido de su test en rojo. Los handlers
`@Auth`-decorados y el código regenerable se cubren por guard-tests directos +
e2e/build.

**Dependencia dura**: `add-storage-account-bc` debe estar mergeado antes de
aplicar este change — provee el token `STORAGE_ACCOUNT_FILE_MANAGER` y el
barrel `@bridges/storage-account/file-manager` que la tarea 1 consume.

## 1. Consumo del port de storage

- [ ] 1.1 (RED) Spec del handler `upload-files`: inyecta `STORAGE_ACCOUNT_FILE_MANAGER` (mock del port, NO del servicio interno de storage), llama `uploadFiles` con el payload resuelto, y crea el `supplier-document` con `status: UPLOADED` referenciando el descriptor devuelto.
- [ ] 1.2 (GREEN) Implementar el handler `upload-files` (y su variante `tenant/upload-files`) inyectando el port por `@Inject(STORAGE_ACCOUNT_FILE_MANAGER)`.

## 2. Transiciones manuales (handlers generados, #region customizations)

- [ ] 2.1 (RED) Unit del guard `validate`: `UPLOADED → VALIDATED`; cualquier otro origen → `BadRequestException` (BR-BPP-SUPPLIER-DOCUMENT-001).
- [ ] 2.2 (GREEN) Implementar el handler `validate` en `#region customizations`.
- [ ] 2.3 (RED) Unit del guard `reject`: estados rechazables `→ REJECTED` + `rejectionNotes`; `LINKED`/`PENDING_UPLOAD` → `BadRequestException` (nueva BR-003).
- [ ] 2.4 (GREEN) Implementar el handler `reject`.
- [ ] 2.5 (RED) Unit del guard `recover`: `REJECTED → UPLOADED` atómico limpiando `rejectionNotes`; otro origen → `BadRequestException` (BR-BPP-SUPPLIER-DOCUMENT-002).
- [ ] 2.6 (GREEN) Implementar el handler `recover`.

## 3. upload-files (GraphQL Upload + resolver)

- [ ] 3.1 Implementar el resolver `upload-files` (y su variante `tenant/upload-files`): recibe el escalar `Upload`, resuelve cada promesa a un stream (mismo patrón que `storageAccountMapResolverFilesWithStream`), y delega en el handler de la tarea 1 (que ya inyecta el port).
- [ ] 3.2 Resolver el controller REST de `upload-files`: dejarlo como stub documentado (no soportado, GraphQL-only) o excluirlo vía `excludedFiles` (decisión de apply; no bloquea).

## 4. Frontend (Signal Forms / componentes)

- [ ] 4.1 Migrar las primitivas de subida a `frontend/src/@aurora/components/`: `ProgressUploaderService` (`progress-uploader`) y el módulo `file-upload` (`getFilesUploaded`).
- [ ] 4.2 `supplier-document`: diálogo de subida (`supplier-document-upload-dialog`) por GraphQL Upload + botones `validate`/`reject`/`recover` en el listado, gateados por permiso.
- [ ] 4.3 Verificar `pnpm --filter aurora-front build` en verde.

## 5. Verificación de integración (e2e)

- [ ] 5.1 e2e en `backend/test/acceptance/business-partner-portal/`: validate (happy + guard), reject (happy + LINKED/PENDING rechazados), recover (happy + limpieza de notas + guard), y upload por GraphQL (crea documento en `UPLOADED` con fichero persistido vía el port real de storage).
- [ ] 5.2 Suite del BC en verde: `pnpm --filter aurora-back test` (scope supplier-document).

## 6. Reglas de negocio (tras `/opsx:archive`)

- [ ] 6.1 `/business-rules:promote`: crear **BR-BPP-SUPPLIER-DOCUMENT-003** (guard de rechazo) con cuerpo real, y **refrescar** las secciones `### Implementa`/`### Tests` de BR-001 y BR-002 a los paths catalyst (hoy apuntan a legacy con nota de migración). Regenerar índice.

## 7. Gates de calidad (contexto FRESCO, no el implementador)

- [ ] 7.1 `/security-review` sobre el diff (superficie: subida de ficheros, guards de transición, permisos). Corregir hallazgos confirmados ANTES del gate final.
- [ ] 7.2 `judgment-day` (revisión dual ciega → fix → re-juicio) sobre el diff completo. Debe juzgar la calidad de los tests (¿fallaría si rompo el guard o el consumo del port?).
