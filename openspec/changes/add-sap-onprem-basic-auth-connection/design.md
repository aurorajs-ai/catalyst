## Context

El BC `sap-integration` se diseñó (change `add-sap-integration-bc`, design **D7**) con un único seam entre S/4 Public Cloud y on-premise: la **conexión** (auth + URL base). Ese seam se materializó como un puerto `SapConnectionPort` + adaptador Public Cloud, con el core OData (`SapClient`) único y apoyado en el puerto. El adaptador on-premise se dejó explícitamente diferido (Non-Goal del slice 1).

Estado actual del seam:

- `SapConnectionPort` (`backend/src/@app/sap-integration/infrastructure/ports/sap-connection.port.ts`): `getToken(): Promise<string>`, `getBaseUrl(): string`, `invalidateToken(): Promise<void>`. **Contrato OAuth-céntrico.**
- `SapClient` (`.../infrastructure/services/sap-client.ts`, líneas ~160-167): obtiene `token = await connectionPort.getToken()` y codifica **a mano** `headers: { Authorization: \`Bearer ${token}\` }`. El `Bearer` está hardcodeado en el cliente.
- `SapPublicCloudAdapter` (`.../infrastructure/adapters/sap-public-cloud.adapter.ts`): OAuth2 Client Credentials, caché de token con floor de TTL, bootstrap inerte/fail-fast (vars `SAP_CONNECTION_TOKEN_URL`/`CLIENT_ID`/`CLIENT_SECRET`/`BASE_URL`), invalidación de token.

El cliente piloto corre un **S/4 on-premise** dentro de la VPN: Aurora alcanza la IP del gateway directamente (conectividad dada por D1 — sin Cloud Connector, sin Integration Suite, Aurora hace el fetch OData). El gateway clásico se autentica con **basic auth** (usuario técnico + contraseña). Basic auth no es un bearer token: es una cabecera `Authorization: Basic base64(user:password)` enviada en cada petición, sin emisión/refresh/expiración.

Las decisiones de este change vienen de una sesión de exploración previa y se capturan tal cual (no se reabren). Tier: **Medium** (run del seam + código custom sobre la forma estándar, dentro de la arquitectura ya establecida).

## Goals / Non-Goals

**Goals:**

- Permitir que Aurora conecte a un S/4 on-premise por basic auth, **reutilizando el `SapClient` existente** (un solo core OData).
- Refactorizar el seam de conexión a una abstracción que cubra basic (la norma on-prem) Y OAuth2 (caso raro) por igual, sin duplicar el core OData.
- Mantener barata y localizada la futura subida a x.509/mTLS, dejándola documentada como seam.

**Non-Goals:**

- x.509/mTLS (solo seam documentado, no implementado — el equipo SAP del cliente confirmó que x.509 "no está ni estará").
- Selección dinámica de conexión por fila de BD (`SapConnection.type` queda informativo/futuro; slice 1 = una conexión activa por env).
- Cualquier cambio al flujo de ingesta / worker / projector, **salvo** el ajuste de `fetchSpec`/`baseUrl` si la verificación del `$metadata` on-premise lo exige.
- Nuevo BC (esto es **aditivo** al BC `sap-integration` existente).

## Decisions

### D1 — Refactor del puerto a nivel de cabecera (approach B), no token-céntrico

El puerto pasa de devolver un token OAuth a devolver la **cabecera de autorización completa**:

```ts
export interface SapConnectionPort {
  getAuthorizationHeader(): Promise<string>; // 'Bearer xxx' (OAuth) | 'Basic base64(user:pass)' (basic)
  getBaseUrl(): string;
  invalidate(): Promise<void>; // OAuth limpia el token cacheado; basic = no-op
}
```

El `SapClient` deja de codificar `Bearer`:

```ts
headers: { Authorization: await this.connectionPort.getAuthorizationHeader() }
```

**Por qué B (header-level) y no token-level:** basic auth no es un bearer token; codificar `Bearer ${x}` en el cliente solo funciona para OAuth. Subiendo la abstracción una capa —de "el token" a "la cabecera"— el cliente queda **agnóstico del esquema de auth**: cada adaptador construye su propia cabecera (`Bearer` o `Basic`). Cubre basic Y OAuth porque ambos SON cabeceras.

**Alternativa considerada (approach A, token-level con flag de esquema):** mantener `getToken()` y añadir `getScheme()` para que el cliente componga `${scheme} ${token}`. Descartada: deja el conocimiento del esquema repartido entre cliente y adaptador, y basic no encaja limpio (no hay "token", hay credenciales codificadas).

**Alternativa considerada y diferida (approach C, transport-level `applyAuth(reqConfig)`):** el puerto recibiría el request config de axios y le aplicaría auth (incluyendo `httpsAgent` para mTLS/x.509). Es la única que cubre x.509 (cert de cliente, no cabecera). **Diferida (YAGNI):** x.509 está descartado por el cliente. La subida B→C es un refactor barato y localizado **precisamente porque el puerto es el seam**: solo cambia la firma del puerto, sus dos adaptadores y la llamada en `SapClient`; el core OData no se toca.

### D2 — Nuevo `SapOnPremiseAdapter` (basic auth), Public Cloud adaptado

Nuevo adaptador `SapOnPremiseAdapter` implementando el puerto refactorizado:

- `getAuthorizationHeader()` → `\`Basic ${Buffer.from(\`${user}:${password}\`).toString('base64')}\``.
- Lee `SAP_CONNECTION_USERNAME` / `SAP_CONNECTION_PASSWORD` (secret **outbound** → cifrado en SOPS, descifrable en runtime, **nunca bcrypt**, igual que el secret OAuth existente — al contrario que los secrets inbound de OAuthApplication).
- `getBaseUrl()` → `SAP_CONNECTION_BASE_URL` (compartido con Public Cloud).
- `invalidate()` → **no-op** (basic no tiene token que invalidar).
- **Sin caché de token** (N/A para basic; cada petición lleva su cabecera).
- **Mismo bootstrap inerte/fail-fast** que el Public Cloud: todas las vars on-prem requeridas ausentes → inerte/disabled con `warn` (no rompe boot); configuración parcial (algunas presentes, otras no) → fail-fast con `InternalServerErrorException` en `onModuleInit`. Vars requeridas on-prem: `SAP_CONNECTION_USERNAME`, `SAP_CONNECTION_PASSWORD`, `SAP_CONNECTION_BASE_URL`.

El `SapPublicCloudAdapter` se **adapta** mecánicamente al nuevo puerto: `getToken()`→`getAuthorizationHeader()` devolviendo `\`Bearer ${token}\``; `invalidateToken()`→`invalidate()`. El resto (caché, floor de TTL, manejo de 401/403 en la emisión del token, bootstrap) **no cambia**.

### D3 — Selección de adaptador por `SAP_CONNECTION_TYPE`, factory provider en el módulo generado

Una env nueva `SAP_CONNECTION_TYPE = public-cloud | on-premise` decide qué adaptador queda enlazado al token `SAP_CONNECTION_PORT`. Se cablea con un **factory provider** en el `sap-integration.module.ts` generado:

```ts
const SAP_CONNECTION_PROVIDER: Provider = {
  provide: SAP_CONNECTION_PORT,
  inject: [ConfigService, SapPublicCloudAdapter, SapOnPremiseAdapter],
  useFactory: (config: ConfigService, publicCloud: SapPublicCloudAdapter, onPremise: SapOnPremiseAdapter) => {
    const type = config.get<string>('SAP_CONNECTION_TYPE', 'public-cloud');
    return type === 'on-premise' ? onPremise : publicCloud;
  },
};
```

Ambos adaptadores se registran como providers (para que el factory los inyecte ya construidos, conservando su `onModuleInit`). **Conexión única activa** (slice 1): el factory resuelve UN adaptador en bootstrap. El campo `SapConnection.type` del agregado queda **informativo/futuro** — la selección dinámica por fila de BD (multi-conexión en runtime) es Non-Goal.

**Por qué factory y no dos tokens / dos clientes:** el `SapClient` inyecta un único `SAP_CONNECTION_PORT`; el factory mantiene esa única dependencia y concentra la decisión en un punto. Registrar el provider por **barrel-and-spread** en el módulo generado (no en un `*.module.ts` paralelo) → **HR-MODULES-001 COMPLY**.

**Por qué el default es `public-cloud`:** preserva el comportamiento actual cuando la env no está puesta (no rompe entornos existentes).

### D4 — Verificación de servicio/ruta OData on-premise (tarea, no bloqueante)

El gateway on-premise usa la ruta clásica `/sap/opu/odata/sap/<SERVICE>/<EntitySet>(...)`. El `BusinessPartnerProjector.fetchSpec` (design original D6) usa `service: 'API_BUSINESS_PARTNER'`. Hay que **confirmar contra el `$metadata` del S/4 del cliente** si el servicio es `API_BUSINESS_PARTNER`, `API_BUSINESS_PARTNER_SRV` u otro, y si el `fetchSpec` necesita ajuste. Posible sub-decisión: hacer el nombre de servicio **configurable por conexión** si difiere entre Public Cloud y on-prem. Esto solo ajusta `baseUrl`/`fetchSpec`; **no bloquea** el adaptador (el adaptador resuelve auth + base URL; la ruta del servicio es responsabilidad del projector/spec).

### D5 — Semántica del 401 bajo basic auth

El `SapClient` ya tiene retry-on-401 (D7 original, F7): ante un 401 invalida el token y reintenta una vez. Ese mecanismo está pensado para OAuth (token caducado → refresh → reintento). Bajo **basic auth un 401 = credenciales incorrectas**, y reintentar con las mismas credenciales no ayuda. Como el `invalidate()` del adaptador on-premise es **no-op**, el retry-on-401 es **inofensivo pero inútil**: invalida nada, reintenta una vez con la misma cabecera, recibe otro 401 y normaliza el error (`SapODataError`). Se **documenta** este comportamiento; no se añade lógica condicional por esquema en el cliente (mantenerlo agnóstico es el objetivo de D1). El operador interpreta un 401 persistente bajo on-prem como `SAP_CONNECTION_USERNAME`/`PASSWORD` mal configurados.

## Risks / Trade-offs

- **[Refactor del puerto rompe los consumidores intra-BC]** (`SapClient`, tests del adaptador Public Cloud, cualquier mock del puerto) → Mitigación: TDD — actualizar primero los tests de los consumidores (rojo), luego el contrato y los adaptadores (verde). Es un BREAKING **interno** al BC; no hay consumidores externos del puerto (es intra-BC, HR-PORTS-001).
- **[Retry-on-401 inútil bajo basic]** → Mitigación: documentado (D5); `invalidate()` no-op lo hace inofensivo. No se añade rama por esquema para no romper la agnosticidad del cliente.
- **[Nuevo secret SOPS `SAP_CONNECTION_PASSWORD`]** → toca la superficie de manejo de secretos. Mitigación: `/security-review` en contexto fresco antes del gate de Medium; el secret es outbound (SOPS, nunca bcrypt, nunca logueado); construir la cabecera Basic sin volcar la contraseña en logs/errores.
- **[Ruta/servicio OData on-prem difiere del Public Cloud]** → Mitigación: tarea de verificación contra `$metadata` (D4); ajusta solo `baseUrl`/`fetchSpec`, no bloquea el adaptador; posible servicio configurable por conexión si difiere.
- **[`SAP_CONNECTION_BASE_URL` compartido entre ambos esquemas]** → la base URL on-prem y Public Cloud tienen formatos distintos (host VPN + `/sap/opu/odata/sap` vs host cloud). Mitigación: la misma var sirve a ambos porque solo UN adaptador está activo por entorno (D3); el valor lo fija el entorno según `SAP_CONNECTION_TYPE`.

## Migration Plan

Cambio **aditivo** al BC existente; sin migración de datos.

Orden de despliegue:

1. Refactor del contrato `SapConnectionPort` (+ actualizar tests de consumidores en rojo).
2. Adaptar `SapPublicCloudAdapter` al nuevo puerto (+ su spec en verde).
3. Actualizar `SapClient` para usar `getAuthorizationHeader()` (+ su spec; aserción "no hay `Bearer` hardcodeado").
4. Nuevo `SapOnPremiseAdapter` (TDD: spec en rojo → impl en verde) + barrel.
5. Factory provider + selección por `SAP_CONNECTION_TYPE` en el módulo generado.
6. Documentar secrets/env en `blueprint/sap-integration/CONTEXT.md` (SOPS).
7. Verificación `$metadata` on-prem; ajustar `fetchSpec`/`baseUrl` si procede.

**Rollback:** dejar `SAP_CONNECTION_TYPE` sin poner (o `public-cloud`) restaura el comportamiento previo: el factory enlaza el adaptador Public Cloud por defecto. El BC sigue inerte si no hay config. No hay datos que revertir.

## Open Questions

- **Nombre/ruta del servicio OData on-premise** — `API_BUSINESS_PARTNER` vs `API_BUSINESS_PARTNER_SRV` u otro: a confirmar contra el `$metadata` del S/4 del cliente (D4). Sub-decisión abierta: ¿servicio configurable por conexión si difiere de Public Cloud?
- **Formato de `SAP_CONNECTION_BASE_URL` on-prem** — confirmar si incluye el prefijo `/sap/opu/odata/sap` o si el projector lo añade vía `fetchSpec.service`; se resuelve junto con la verificación del `$metadata`.
