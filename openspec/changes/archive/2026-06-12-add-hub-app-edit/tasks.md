# Tasks: add-hub-app-edit

## 1. Backend — inmutabilidad de code/applicationId (TDD)

- [x] 1.1 Escribir test que FALLE en `backend/src/@app/hub/app/application/update/hub-update-app-by-id.handler.spec.ts`: un payload con `code` y `applicationId` distintos a los persistidos llega al handler → el service de update recibe el objeto SIN esos campos; los demás campos (p. ej. `name`, `isActive`) sí pasan; el response devuelve los valores persistidos. Runner scopeado: `pnpm --filter <backend-pkg> test -- hub-update-app-by-id` (resolver `<backend-pkg>` del package.json del workspace backend). Atención al gotcha de `catalyst-backend-testing`: `@ApplySchema`/`@EmitEvent` se ejecutan dentro del TestingModule.
- [x] 1.2 Implementar el strip en `hub-update-app-by-id.handler.ts`: `delete` de `code` y `applicationId` del payload antes del `Obj.diff`, con comentario que cite la regla (`@rule` JSDoc hacia la regla nueva una vez promovida; mientras, referencia a BR-HUB-APP-006/009/012). Ver test en verde.

## 2. Frontend — flujo de edición

- [x] 2.1 `app-list-actions-cell.component.ts`: añadir ítem *Edit* al dropdown con icono `lucidePencil` e input `onRequestEdit`, copiando la forma del template actual del CLI (`__module_name__-list-actions-cell.component.ts.eta`); actualizar el comentario obsoleto "HubApp excludes update".
- [x] 2.2 `app-list.component.ts`: método `onEdit(app)` que llama a `shell.fetchForEdit(app.id)`, setea `dialogInitial`/`dialogMode('edit')` y abre el diálogo; pasar `onRequestEdit` al cell en la columna actions; título y botón del diálogo dependientes del modo (la rama de update de `onDialogSave` ya existe — no duplicar).
- [x] 2.3 `app-form.component.ts`: añadir switch `HlmSwitch` para `isActive` (markup del template actual para booleans); en el `effect` existente, si `mode() === 'edit'` deshabilitar el control `code` y desactivar los validators de `redirectUri`; renderizar el campo `redirectUri` solo con `@if (mode() === 'new')`; actualizar el comentario obsoleto del encabezado.
- [x] 2.4 Verificar que el fragment `fields` compartido por `APP_DETAIL_CONFIG` cubre todos los campos del form en edit (incluye `isActive` y `application { id code name }`; NO incluye `secret` — BR-HUB-APP-003).
- [x] 2.5 i18n del scope `hub`: añadir/verificar las claves que use el flujo de edición (título del diálogo en modo edit, label del switch `isActive`, ítem *Edit* del menú) en TODOS los idiomas presentes del scope; verificar que las claves globales (`Edit`, `Save`, `Updated.F/M`) ya existen antes de crear duplicados.

## 3. Verificación funcional

- [x] 3.1 Smoke manual en `http://localhost:4200/hub/app`: abrir Edit desde el menú de una fila → form prellenado con `code` deshabilitado y sin `redirectUri` → cambiar `name` y alternar `isActive` → guardar → toast de éxito y listado refrescado con los nuevos valores; reabrir y confirmar persistencia.
- [x] 3.2 Verificar vía API (GraphQL playground o curl) que un `hubUpdateAppById` con `code`/`applicationId` alterados responde con los valores originales intactos.

## 4. Gates de calidad (contexto FRESCO, no el implementador)

- [x] 4.1 `/security-review` sobre el diff del cambio: el strip endurece la inmutabilidad de la identidad OAuth del satélite (client_id + vínculo OAuthApplication); confirmar que no quedan otras rutas que muten `code`/`applicationId` y corregir hallazgos confirmados.
- [x] 4.2 `/code-review` (gate de tier Medium) sobre el diff completo; juzgar CALIDAD de los tests nuevos (¿fallaría el test 1.1 si se rompe el strip?); corregir hallazgos confirmados.

## 5. Cierre

- [x] 5.1 Tras `/opsx:archive`, ejecutar `/business-rules:promote` para cristalizar la regla nueva declarada en la proposal (inmutabilidad de `code`/`applicationId` en update de HubApp).
