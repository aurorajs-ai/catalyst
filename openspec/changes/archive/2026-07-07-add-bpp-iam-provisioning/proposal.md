## Why

El BC `business-partner-portal` ya expone los 9 CRUD generados (change base
`add-business-partner-portal-bc`), pero un proveedor no es utilizable hasta que
existe su identidad en IAM: un `IamTenant` hijo que lo aísla y las cuentas de
acceso (`IamAccount` + `IamUser`) de sus contactos. Hoy ese aprovisionamiento
es manual. Esta fase automatiza el ciclo de vida IAM enganchándolo a las
operaciones de `business-partner` y `partner-contact`, replicando el patrón ya
probado del HUB (`BR-HUB-APP-014/015/008`: provisión/deprovisión atómica con
asimetría deliberada de borrado).

## What Changes

- Al **crear** un `business-partner`, se crea de forma atómica su `IamTenant`
  hijo (padre = `BUSINESS_PARTNER_PORTAL_PARENT_TENANT_ID`), con `name` tomado
  del nombre del partner. Si el aprovisionamiento IAM falla, la creación del
  partner **no se comitea** (transacción única, rollback total).
- Al **editar** un `business-partner`, se sincroniza el `name` del `IamTenant`
  asociado.
- Al **borrar** un `business-partner`, se borra su `IamTenant` hijo (y en
  cascada las cuentas de sus contactos). **BREAKING** respecto al legacy, que
  conservaba el tenant huérfano: aquí el borrado del partner es dueño del
  borrado del tenant (asimetría deliberada, decisión del usuario).
- Al **crear/editar** un `partner-contact` con `isUser = true`, se aprovisiona
  o sincroniza su `IamAccount` + `IamUser` bajo el tenant del partner. Con
  `isUser = false` (o al borrar el contacto), se elimina la cuenta asociada.
- Solo un contacto por `business-partner` puede ser `isPrincipal`; el
  aprovisionamiento respeta esa unicidad.
- Nuevos **ports/adapters cross-BC en `@bridges/iam`**: writer de `IamTenant`
  (create/update/delete) y writer de aprovisionamiento de cuenta
  (`IamAccount` + `IamUser`), consumidos desde el BC proveedor.
- Un **servicio de aprovisionamiento** en `business-partner-portal` orquesta
  esos ports; los handlers generados `create/update/delete` de
  `business-partner` y `partner-contact` lo invocan mediante un hook fino.
- **Frontend**: el formulario de `partner-contact` expone el toggle `isUser` y,
  cuando está activo, el grupo de credenciales; el nombre del partner alimenta
  el `name` del tenant (sin campo extra en la UI).
- Se **consumen** los 3 key-values sembrados en la fase base
  (`BUSINESS_PARTNER_PORTAL_PARENT_TENANT_ID`,
  `BUSINESS_PARTNER_PORTAL_OAUTH_CLIENT_ID`,
  `BUSINESS_PARTNER_PORTAL_CONTACT_ROLE_ID`), ya no con `value: null`.

## Capabilities

### New Capabilities

- `business-partner-portal-iam-provisioning`: aprovisionamiento automático de
  identidad IAM (tenant hijo + cuentas de contacto) gobernado por el ciclo de
  vida de `business-partner` y `partner-contact`, atómico y con deprovisión en
  cascada.

### Modified Capabilities

<!-- La capability base `business-partner-portal-modules` ya anticipa este
     follow-up en su Purpose y NO cambia sus requisitos: los CRUD siguen
     siendo los estándar del generador. El comportamiento IAM se añade como
     capability nueva que se compone sobre ellos, no como modificación de sus
     requisitos. -->

Ninguna. La capability base `business-partner-portal-modules` ya declara este
aprovisionamiento como follow-up en su Purpose; sus requisitos no cambian.

## Business rules affected

- `BR-IAM-ACCOUNT-001` — **mantiene** (referenciada). El aprovisionamiento crea
  `IamAccount`/`IamUser` pero NO recalcula `dPermissions`; ese recálculo sigue
  ocurriendo en la emisión de token, como establece la regla. Sin conflicto.
- `BR-BPP-SUPPLIER-DOCUMENT-001` / `BR-BPP-SUPPLIER-DOCUMENT-002` — **mantiene**
  (no tocadas). Pertenecen a otro agregado (`supplier-document`) y a otro
  follow-up.
- `BR-HUB-APP-014` / `BR-HUB-APP-015` / `BR-HUB-APP-008` — **mantiene** (no
  tocadas). Viven en el BC `hub`; se citan solo como precedente arquitectónico
  del patrón de provisión/deprovisión atómica y asimetría de borrado.

### Nuevas

- BR-BPP en `business-partner-portal/business-partner` — Provisión atómica de
  `IamTenant` hijo al crear un business-partner (rollback si el IAM falla)
- BR-BPP en `business-partner-portal/business-partner` — Deprovisión atómica:
  borrar un business-partner borra su `IamTenant` en cascada (asimetría
  deliberada respecto al legacy, que dejaba el tenant huérfano)
- BR-BPP en `business-partner-portal/partner-contact` — El flag `isUser`
  gobierna el ciclo de vida de `IamAccount` + `IamUser` del contacto
  (crea/sincroniza/borra)
- BR-BPP en `business-partner-portal/partner-contact` — Unicidad del contacto
  principal (`isPrincipal`) por business-partner

## Harness rules applicable

- `HR-BRIDGES-001` (blocking) — **COMPLY**. Los nuevos ports/adapters IAM
  (writer de tenant, writer de aprovisionamiento de cuenta) son cruce entre
  el BC `business-partner-portal` y el BC `iam`, y viven en `@bridges/iam/...`,
  nunca como `@app`→`@app`.
- `HR-BARRELS-002` (blocking) — **COMPLY**. El barrel de módulo de `@bridges`
  expone contratos (interfaces + tokens); los adapters se importan por su
  sub-barrel.
- `HR-BARRELS-001` (informational) — **COMPLY**. Todos los activos se importan
  por barrel público, no por deep-path.
- `HR-ACL-001` (blocking, content-blocked) — **COMPLY**. Los adapters usan los
  tipos canónicos de `@api/graphql`; sin `as unknown as` ni interfaces locales
  que dupliquen forma.
- `HR-CODEGEN-001` (blocking) — **COMPLY**. Los handlers generados
  `create/update/delete` se editan directamente para insertar el hook fino;
  `.origin` reconcilia en la siguiente regeneración. Sin módulo sombra.
- `HR-MODULES-001` (blocking) — **COMPLY**. El servicio y los providers se
  registran en el módulo estándar del BC (`@api/business-partner-portal`), sin
  módulo paralelo.
- `HR-FLOWS-001` (informational, path `@app/**`) — **COMPLY**. No se introduce
  un flow hand-written con transporte propio: el aprovisionamiento se orquesta
  dentro del `main()` de los handlers CRUD existentes; sin dispatch duplicado.
- `HR-MODES-001` (informational) — **COMPLY**. La lógica es targeted al ciclo
  de vida IAM del partner/contacto; los ports cross-BC son la generalización
  mínima que exige HR-BRIDGES-001, no un loop defensivo especulativo.

## Impact

- **Backend**
  - `backend/src/@bridges/iam/tenant/` — nuevo port writer (`create`/`update`/
    `delete`) + adapter (envuelve los handlers IAM de tenant).
  - `backend/src/@bridges/iam/account/` — nuevo port de aprovisionamiento de
    cuenta (`IamAccount` + `IamUser`) + adapter.
  - `backend/src/@bridges/providers/*.bridge.ts` + `bridges.module.ts` —
    wiring y export de los nuevos tokens.
  - `backend/src/@app/business-partner-portal/` — servicio de aprovisionamiento
    + hooks finos en los handlers `create/update/delete` de `business-partner`
    y `partner-contact`; transacción única con `repositoryOptions.transaction`.
  - `backend/src/@api/business-partner-portal/business-partner-portal.module.ts`
    — registro del servicio y providers.
- **Frontend**
  - Formulario de `partner-contact`: toggle `isUser` + grupo de credenciales
    condicional.
- **Dependencias / sistemas**
  - Consume los handlers IAM existentes (tenant, account, user) vía ports.
  - Consume los 3 key-values de configuración del BC (ya sembrados).
  - Toca la superficie de seguridad (creación de cuentas y credenciales) →
    exige `/security-review` antes del gate final `judgment-day`.
