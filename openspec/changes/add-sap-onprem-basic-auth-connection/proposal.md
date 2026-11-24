## Why

El BC `sap-integration` solo sabe conectarse a S/4 **Public Cloud** vía OAuth2 Client Credentials (slice 1, design D7). El cliente piloto corre un **S/4 on-premise** al que Aurora accede directamente desde dentro de la VPN (conectividad dada: sin Cloud Connector, sin Integration Suite), y ese gateway clásico se autentica con **basic auth** (usuario técnico + contraseña), no con bearer tokens. Hoy el `SapConnectionPort` está modelado en torno a OAuth (`getToken(): Promise<string>`) y el `SapClient` codifica `Authorization: Bearer ${token}` a mano, así que no hay forma de conectar al on-premise sin abrir el seam de conexión.

## What Changes

- **BREAKING (interno, intra-BC)**: se refactoriza el contrato `SapConnectionPort` de un modelo OAuth-céntrico a un modelo **a nivel de cabecera** (approach B):
  - `getToken(): Promise<string>` → `getAuthorizationHeader(): Promise<string>` (devuelve `Bearer xxx` para OAuth o `Basic base64(user:pass)` para basic).
  - `invalidateToken(): Promise<void>` → `invalidate(): Promise<void>` (OAuth limpia el token cacheado; basic = no-op).
  - `getBaseUrl(): string` se mantiene.
- El `SapClient` deja de codificar `Bearer` a mano y pasa a `Authorization: await port.getAuthorizationHeader()`.
- El `SapPublicCloudAdapter` existente se **adapta** al nuevo puerto (mismo comportamiento OAuth, ahora devolviendo `Bearer ${token}` y renombrando `invalidateToken`→`invalidate`).
- Se añade un **nuevo `SapOnPremiseAdapter`** que implementa el puerto refactorizado con basic auth: lee `SAP_CONNECTION_USERNAME`/`SAP_CONNECTION_PASSWORD` (secret outbound → cifrado en SOPS, nunca bcrypt), construye `Basic ${base64(user:password)}`, sin caché de token (N/A para basic), con la **misma** lógica inerte/fail-fast de bootstrap que ya tiene el adaptador Public Cloud (todas las vars ausentes → inerte con warn; configuración parcial → fail-fast en boot).
- **Selección de adaptador** por env `SAP_CONNECTION_TYPE = public-cloud | on-premise`, vía un **factory provider** que enlaza `SAP_CONNECTION_PORT` al adaptador correcto en el `sap-integration.module.ts` generado (barrel-and-spread). Conexión única activa (slice 1); el campo `SapConnection.type` del agregado queda informativo/futuro (selección dinámica por fila = fuera de alcance).
- **Tarea de verificación** (no bloqueante): confirmar contra el `$metadata` del S/4 on-premise del cliente el nombre/ruta del servicio OData (`API_BUSINESS_PARTNER` vs `API_BUSINESS_PARTNER_SRV` u otro) y ajustar `baseUrl`/`fetchSpec` del `BusinessPartnerProjector` si hace falta.
- Documentación: nuevos secrets en SOPS/env y `SAP_CONNECTION_TYPE` en `blueprint/sap-integration/CONTEXT.md`.

x.509/mTLS queda documentado **solo como seam futuro** (approach C, transport-level `applyAuth(reqConfig)` con `httpsAgent`): NO se implementa (YAGNI; el equipo SAP del cliente confirmó que x.509 "no está ni estará"). La elección de B mantiene barata la futura subida a C porque el puerto ES el seam.

## Capabilities

### New Capabilities

- `sap-connection-auth`: el contrato de conexión a SAP a nivel de cabecera de autorización (`getAuthorizationHeader`/`getBaseUrl`/`invalidate`), sus dos adaptadores (Public Cloud OAuth bearer; on-premise basic), la selección de adaptador por `SAP_CONNECTION_TYPE`, el bootstrap inerte/fail-fast y la semántica del 401 bajo basic auth.

### Modified Capabilities

<!-- Ninguna capability con spec previo cambia a nivel de requisitos. El BC sap-integration aún no tiene spec archivado (el change add-sap-integration-bc no está archivado), así que el seam de conexión se captura como capability NUEVA. -->

None

## Business rules affected

None

## Harness rules applicable

- **HR-PORTS-001 — COMPLY**: el puerto `SapConnectionPort` refactorizado y sus adaptadores viven en `backend/src/@app/sap-integration/infrastructure/ports/` y `.../adapters/` (puerto hexagonal intra-BC, no cross-BC `@bridges`). El refactor conserva esa ubicación; no hay inversión `@aurora → @app`.
- **HR-MODULES-001 — COMPLY**: el factory provider que enlaza `SAP_CONNECTION_PORT` se registra por barrel-and-spread en el `sap-integration.module.ts` **generado** (`backend/src/@api/sap-integration/sap-integration.module.ts`), sin módulo paralelo ni shadow module; la edición se reconcilia vía `.origin`.

## Impact

- **Código (intra-BC, aditivo + refactor de seam)**:
  - `backend/src/@app/sap-integration/infrastructure/ports/sap-connection.port.ts` (contrato refactorizado).
  - `backend/src/@app/sap-integration/infrastructure/adapters/sap-public-cloud.adapter.ts` (adaptado al nuevo puerto) + su `.spec.ts`.
  - `backend/src/@app/sap-integration/infrastructure/adapters/sap-on-premise.adapter.ts` (nuevo) + `.spec.ts` + barrel `adapters/index.ts`.
  - `backend/src/@app/sap-integration/infrastructure/services/sap-client.ts` (usa `getAuthorizationHeader()`) + su `.spec.ts`.
  - `backend/src/@api/sap-integration/sap-integration.module.ts` (factory provider de selección).
- **Config/secrets**: nuevas vars `SAP_CONNECTION_TYPE`, `SAP_CONNECTION_USERNAME`, `SAP_CONNECTION_PASSWORD` (las dos últimas, secret outbound → SOPS). Documentadas en `blueprint/sap-integration/CONTEXT.md`.
- **Sin nuevas dependencias**. Sin migración de datos.
- **Verificación externa**: `$metadata` del S/4 on-premise del cliente (solo ajusta `baseUrl`/`fetchSpec`, no bloquea el adaptador).
- **Tier**: Medium. Gates: TDD activo, `/code-review` (fresh), `/security-review` (fresh, por el nuevo secret SOPS).
