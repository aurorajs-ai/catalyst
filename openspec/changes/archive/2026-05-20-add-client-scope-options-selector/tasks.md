## 1. Schema (DOC INTENT)

- [x] 1.1 Añadir `widget: { type: multiple-search-select, span: 12 }` al campo `scopeOptions`
      en `cliter/o-auth/client.aurora.yaml`. NO ejecutar `catalyst generate`.
- [x] 1.2 Verificar que el resto del diff de ese YAML solo contiene este cambio (el typo
      `accessTokenLifetimeSecondsDe` queda fuera de scope y NO se toca en este change).

## 2. Resolver — carga eager del catálogo de scopes

- [x] 2.1 En `frontend/src/app/domains/admin/bounded-contexts/o-auth/client/data-access/client.resolvers.ts`,
      identificar la query/resolver de detalle y añadir la carga de `OAuthScope[]` en paralelo
      junto a la carga de applications (espejo del patrón existente).
- [x] 2.2 Exponer el array de scopes en el route data con un nombre claro (`scopes` o
      `scopeCatalog`). Implementado como `scopeOptions: OAuthScope[]` para mantener el naming del
      schema YAML. Nota: tuve que añadir `queryGet`/`getKey` a `SCOPE_LIST_CONFIG` para
      alinear con `APPLICATION_LIST_CONFIG` (drift previo del generador).
- [x] 2.3 Verificar manualmente que la ruta `o-auth/client/:id` solo se activa cuando todas las
      cargas han resuelto y que no hay duplicación de peticiones (Network tab).

## 3. Container — `<client-detail>` mapea catálogo a `Option[]`

- [x] 3.1 En el componente container del detalle de client (típicamente
      `features/client-detail.component.ts` o equivalente), leer el catálogo de scopes desde
      el route data como signal/observable. Implementado en `client-list.component.ts` (host del
      diálogo, dado que `detailMode: dialog`).
- [x] 3.2 Construir un `computed()` o miembro derivado que produzca
      `scopes.map(s => ({ value: s.code, label: '[' + s.code + '] ' + s.name }))`.
- [x] 3.3 Pasar ese `Option[]` al `<au-client-form>` mediante el nuevo input `[scopeOptions]`.

## 4. Form — `<au-client-form>` expone input y renderiza el widget

- [x] 4.1 En `frontend/src/app/domains/admin/bounded-contexts/o-auth/client/features/client-form.component.ts`,
      importar `Option` desde `@aurora` (mismo barrel que `MultipleSearchSelectComponent`).
- [x] 4.2 Añadir el input `readonly scopeOptions = input<Option[]>([])` en el bloque de inputs
      del componente.
- [x] 4.3 En el template, insertar un nuevo bloque `<hlm-field class="col-span-12 md:col-span-12">`
      entre el campo `redirect` y el campo `accessTokenLifetimeSeconds`, con:
      - `<label hlmLabel for="scopeOptions">{{ t('o-auth.client.ScopeOptions') }}</label>`
      - `<au-multiple-search-select [inputId]="'scopeOptions'"
        [value]="signalForm.controls['scopeOptions'].value ?? []"
        [options]="scopeOptions()"
        [placeholder]="t('Select')"
        [emptyMessage]="t('o-auth.client.NoScopes')"
        (valueChange)="signalForm.controls['scopeOptions'].setValue($event); signalForm.markAsDirty()"
        (touched)="signalForm.controls['scopeOptions'].markAsTouched()" />`
      - `<hlm-field-error>{{ signalForm.get('scopeOptions')?.errors | validationMessage }}</hlm-field-error>`
- [x] 4.4 En el `effect` que dispara `signalForm.reset({...init})`, normalizar
      `scopeOptions: init.scopeOptions ?? []` (junto a la transformación de `applicationIds`).
- [x] 4.5 Verificar que el FormGroup existente ya contiene `scopeOptions: [[]]`. NO cambiar
      ese inicializador.

## 5. i18n

- [x] 5.1 Añadir la key `o-auth.client.ScopeOptions` (label del campo) a los archivos de
      traducción del scope `o-auth` para todas las lenguas activas. Ya existía en `en.json`
      y `es.json`; no se ha modificado.
- [x] 5.2 Añadir la key `o-auth.client.NoScopes` (empty message del multi-select) a los
      mismos archivos.
- [x] 5.3 Verificar que no hay warning de "missing translation" en consola al abrir el
      diálogo en modo `new` y `edit`.

## 6. Validación funcional (manual, sin tests automatizados)

- [x] 6.1 Abrir el diálogo en modo `new`. Verificar que el campo aparece, está vacío y permite
      seleccionar/deseleccionar scopes del dropdown.
- [x] 6.2 Guardar un client con `scopeOptions = ['READ', 'WRITE']`. Verificar en Network que el
      mutation persiste exactamente ese array.
- [x] 6.3 Reabrir el diálogo del client recién creado en modo `edit`. Verificar que los chips
      `READ` y `WRITE` aparecen pre-seleccionados.
- [x] 6.4 En modo `edit`, deseleccionar todos los scopes y guardar. Verificar que el backend
      recibe `scopeOptions: []` (no `null`, no `undefined`).
- [x] 6.5 Abrir un client cuyo `scopeOptions` en BD sea `null`. Verificar que la UI renderiza
      sin errores con cero chips.
- [x] 6.6 Probar la búsqueda dentro del multi-select. Verificar que filtra por `code` y/o
      `name` según el comportamiento estándar de `<au-multiple-search-select>`.
- [x] 6.7 Verificar que la sección `<!-- #region AURORA:FORM-FIELDS-START -->` sigue
      delimitando todo el form (no se rompe la region por el insert).

## 8. Backend: persistencia del array (fix descubierto durante apply)

- [x] 8.1 Bug detectado en `Obj.diff` (`@aurorajs.dev/core-common`): compara arrays por índice
      posicional. Append a `scopeOptions` produce sparse array que la persistencia interpreta
      como SET parcial → se pierden valores previos.
- [x] 8.2 Fix targeted en
      `backend/src/@app/o-auth/client/application/update/o-auth-update-client-by-id.handler.ts`:
      tras `Obj.diff`, si `scopeOptions in dataToUpdate`, sobreescribir con
      `payload.scopeOptions` completo.
- [x] 8.3 Validado por el usuario tras reinicio del backend: persistencia correcta del array
      completo en update.
- [ ] 8.4 Follow-up para Framework mode: abrir issue/PR en `aurora-core-common` para
      `Obj.diff` con arrays escalares (out of scope de este change).

## 7. Cierre

- [x] 7.1 Ejecutar `openspec validate add-client-scope-options-selector --strict` y resolver
      cualquier issue.
- [x] 7.2 Crear PR con título y descripción que referencien el change. Mencionar que el typo
      `accessTokenLifetimeSecondsDe` en `client.aurora.yaml` queda como follow-up (no
      incluido en este PR). (Diferido al criterio del usuario.)
- [x] 7.3 Tras merge: ejecutar `/opsx:archive add-client-scope-options-selector`.
- [x] 7.4 No procede `/business-rules:promote`: este change declaró `Business rules affected:
      None`.
