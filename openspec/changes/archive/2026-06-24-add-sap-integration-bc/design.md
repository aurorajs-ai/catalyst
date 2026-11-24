## Context

SAP es lento y caro de desarrollar contra él directamente: todo cambio que pasa por el equipo SAP/ABAP multiplica coste y plazo. Necesitamos desarrollar procesos sobre datos de SAP sin ese impedimento. La estrategia (validada en una sesión de diseño previa) es una **réplica local viva** de los datos de SAP, alimentada por los eventos de negocio que S/4 emite (CDC), detrás de una Anti-Corruption Layer, más un **plano de control** que vigile la sincronización.

Hechos de SAP que condicionan el diseño (verificados contra documentación oficial):
- Los eventos de negocio de S/4 son **notification-only**: traen el `type` (CloudEvents) y la **clave** del objeto, nunca el objeto completo. Flujo obligado = **push-then-pull** (recibo evento → llamo OData por clave para traer el estado actual).
- Entrega **at-least-once**, **sin garantía de orden**, sin exactly-once (SAP Event Mesh).
- Los `Deleted` traen solo la clave y el objeto ya no existe en OData (404).
- Conectividad externa→OData = **OAuth2 Client Credentials**; difiere entre S/4 Public Cloud y on-premise solo en auth + URL base.

Restricción dura que gobierna todo: **cero desarrollo SAP-side/ABAP**. El BC consume solo capacidades estándar y configurables de SAP.

Este es el **slice 1** (piloto BusinessPartner). El BC se diseña autocontenido para ser instalable vía CLI más adelante, pero la instalación como tal queda fuera de este slice.

## Goals / Non-Goals

**Goals:**
- Sincronizar BusinessPartner de SAP a una réplica local Aurora, dirigido por eventos, de forma fiable y observable.
- Establecer el patrón reutilizable: cliente SAP compartido + dispatch genérico + contrato de proyección por entidad, de modo que añadir una entidad nueva sea solo escribir su projector.
- Que toda la tubería —incluido el callback a SAP, el paso más frágil— sea observable en el propio BC (la misión: *velar por* la integración).

**Non-Goals (diferido a fases posteriores):**
- Adaptador on-premise (solo Public Cloud en slice 1).
- Empaquetado/instalación vía CLI (`scripts/packager` + `catalyst add`).
- UI de dead-letter y replay manual.
- Coalescing de fetches en ráfagas.
- Event Mesh compartido multi-cliente (modelo de negocio futuro).
- Pulido del dashboard.

## Decisions

### D1 — Aurora hace el fetch (Opción 2), no SAP Integration Suite

El callback OData lo ejecuta Aurora, no un iFlow de IS. **Por qué:** ownership y observabilidad de la tubería (la misión del BC) + la restricción de cero ABAP. **Alternativa descartada (Opción 1, la de referencia de SAP):** que IS enriquezca el evento (thin→fat) y nos entregue el objeto completo. Se descarta porque requiere desarrollar y mantener un iFlow de enriquecimiento **por objeto** en el lado SAP — justo el impedimento que evitamos. El filtrado por tipo se mantiene barato (es configuración de la suscripción en Event Mesh, no desarrollo). Trabajo de framework mode (HR-MODES-001 COMPLY).

### D2 — Entrada por cola de Event Mesh (pull), no webhook

El consumidor **tira** (pull) de una cola de Event Mesh. **Por qué:** backpressure — con push-then-pull y los rate-limits de SAP (429), necesitamos consumir a nuestro ritmo; con webhook (push) un endpoint lento provoca tormenta de reentregas. La cola además es durable si Aurora cae. El filtrado por tipo vive en la suscripción de la cola (independiente del transporte), así que webhook no aportaría filtrado extra. **Alternativa descartada:** webhook (push).

### D3 — Idempotencia por `id`, orden por `time`, sin coalescing (slice 1)

`UNIQUE(eventId)` sobre el `id` del CloudEvent descarta el mismo evento reentregado (at-least-once). Como cada procesamiento **re-fetchea el estado actual**, el desorden converge a la verdad; el `time` resuelve last-write-wins cuando hace falta. El **coalescing** (varios eventos distintos del mismo objeto → un fetch) es una optimización de ráfagas que se difiere: el throttle ya protege a SAP y el pipeline es idempotente. NOTA: idempotencia-por-`id` (mismo evento) ≠ coalescing (eventos distintos del mismo objeto).

### D4 — El handoff worker→proyección es por puerto (DI), no event-emitter

El worker invoca un puerto, no emite un evento. **Por qué:** el flujo es call/response — necesita el `fetchSpec` del consumidor **antes** del fetch (una consulta) y el **resultado** del `project` **después** (para retry/DLQ/EventLog). `@nestjs/event-emitter` es fire-and-forget: pierde ambos y no tiene durabilidad. Usar `emitAsync` para recuperar resultados sería usar eventos como RPC (anti-patrón) y sigue sin resolver el fetchSpec-antes. **`event-emitter` se reserva** para notificaciones de dominio **post-sync** (`emit('partner.synced')` → host reacciona best-effort), donde fire-and-forget es lo correcto.

### D5 — Primitivo de dispatch genérico `KeyedHandlerRegistry` + `@Handler` en `@aurora`

El mecanismo de dispatch es un primitivo genérico de framework (decisión: en `@aurora` desde el inicio). **Clave conceptual (multi-método):** a diferencia del `CommandBus` de CQRS —que resuelve un handler y llama a su único método `execute`— este registry **resuelve la INSTANCIA por clave y te la devuelve**; el caller (el worker) orquesta los métodos que necesite. Por eso es agnóstico de interfaz y de número de métodos, y soporta el contrato multi-método del projector y el fan-out.

```ts
// @aurora — decorator: marca un provider como handler de una o más claves
export const HANDLER_KEYS = Symbol('handler-keys');
export function Handler(...keys: string[]): ClassDecorator {
  return (target) => { Reflect.defineMetadata(HANDLER_KEYS, keys, target); };
}

// @aurora — registry: descubre los @Handler en bootstrap y resuelve INSTANCIAS por clave
@Injectable()
export class KeyedHandlerRegistry<T> implements OnModuleInit {
  private readonly byKey = new Map<string, T[]>();
  constructor(private readonly discovery: DiscoveryService) {}

  onModuleInit(): void {
    for (const w of this.discovery.getProviders()) {
      const keys: string[] | undefined =
        w.metatype && Reflect.getMetadata(HANDLER_KEYS, w.metatype);
      if (!keys) continue;
      for (const k of keys) {
        const list = this.byKey.get(k) ?? [];
        list.push(w.instance as T);
        this.byKey.set(k, list);
      }
    }
  }

  resolveAll(key: string): T[] {     // ← devuelve OBJETOS; NO llama métodos (el caller orquesta)
    return this.byKey.get(key) ?? [];
  }
}
```

Es agnóstico de dominio (no depende de app ni de ningún BC) → **HR-PORTS-001 COMPLY** (no hay inversión `@aurora → app`). **Alternativa descartada:** reutilizar el `CommandBus` de CQRS (mono-método, no encaja el contrato multi-método sin forzarlo). **Trade-off aceptado:** al vivir en `@aurora` pasa a ser baseline de framework que los proyectos destino deben tener (consecuencia de elegir esto frente a alojarlo dentro del BC); su API se tratará como v0 iterable hasta que un segundo consumidor la valide.

### D6 — Contrato `SapEventProjector` (multi-método) + fan-out, en `@bridges`

El puerto y su token viven en `@bridges/sap-integration/`; los adapters de cada BC consumidor en `@bridges/<consumer-bc>/`, cableados por `BridgesModule` → **HR-BRIDGES-001 COMPLY**. El `project` consume el tipo canónico y valida en runtime, nunca `as unknown as` → **HR-ACL-001 COMPLY** (content-blocked).

```ts
// @bridges/sap-integration — el contrato multi-método
export interface SapEventProjector {
  readonly handles: string[];                              // tipos de evento que atiende
  fetchSpec(event: SapEvent): SapFetchSpec;                // QUÉ pedir a OData
  project(raw: unknown, event: SapEvent): Promise<void>;   // ACL + upsert en su réplica
  remove(key: string, event: SapEvent): Promise<void>;     // política de borrado del consumidor
}

// @bridges/partner — un projector concreto (piloto)
@Handler('sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1',
         'sap.s4.beh.businesspartner.v1.BusinessPartner.Changed.v1',
         'sap.s4.beh.businesspartner.v1.BusinessPartner.Deleted.v1')
@Injectable()
export class BusinessPartnerProjector implements SapEventProjector {
  readonly handles = [/* los tres tipos de arriba */];
  constructor(private readonly repo: PartnerReplicaRepository) {}

  fetchSpec(e: SapEvent): SapFetchSpec {
    return { service: 'API_BUSINESS_PARTNER', entitySet: 'A_BusinessPartner',
             key: { BusinessPartner: e.data.BusinessPartner },
             expand: ['to_BusinessPartnerAddress', 'to_BusinessPartnerRole'] };  // API_BUSINESS_PARTNER es OData V2
  }
  async project(raw: unknown, e: SapEvent): Promise<void> {
    const bp = parseBusinessPartner(raw);          // ACL: validación runtime, sin double-cast
    await this.repo.upsert(toPartnerReplica(bp));  // upsert idempotente
  }
  async remove(key: string): Promise<void> {
    await this.repo.markInactive(key);             // política del consumidor (no soft-delete global)
  }
}
```

```ts
// @app/sap-integration — el worker: AQUÍ se orquesta el multi-método
@Processor(SAP_SYNC_QUEUE)                          // BullMQ
export class SapSyncWorker extends WorkerHost {
  constructor(
    private readonly registry: KeyedHandlerRegistry<SapEventProjector>,
    private readonly sap: SapClient,
    private readonly eventLog: EventLogService,
  ) { super(); }

  async process(job: Job<SapEventJob>): Promise<void> {
    const { event } = job.data;
    const projectors = this.registry.resolveAll(event.type);   // ← fan-out (0..N instancias)
    if (projectors.length === 0) { this.eventLog.noProjector(event); return; }

    if (isDeleted(event)) {
      for (const p of projectors) await p.remove(keyOf(event), event);   // sin fetch (404)
    } else {
      const spec = mergeSpecs(projectors.map(p => p.fetchSpec(event)));  // 1 spec combinado
      const raw  = await this.sap.fetch(spec);                           // 1 sola llamada OData
      for (const p of projectors) await p.project(raw, event);           // N proyecciones
    }
    await this.eventLog.markProcessed(event.id);
    // si cualquier paso lanza → BullMQ reintenta el job (re-proyectar es inofensivo: upsert idempotente);
    // agotados los reintentos → dead-letter. El integration BC SIEMPRE conoce el resultado.
  }
}
```

Esto es lo que el `event-emitter` no puede dar (D4): el worker tiene el resultado de cada `project` y puede reintentar / dead-letter / registrar. El multi-método vive en la **interfaz** y en el **worker**, no en el primitivo de dispatch.

### D7 — Cliente SAP dentro del BC: core OData + `SapConnectionPort` + adaptador Public Cloud

El cliente SAP vive dentro del BC (única puerta a SAP). El único seam entre Public Cloud y on-premise es la **conexión** (auth + URL base): por eso **un puerto** `SapConnectionPort` + **adaptadores** (Public Cloud en slice 1; on-prem diferido), y el core OData (construcción de petición, `$batch`, 429/backoff, throttle, normalización de errores) **es único** y se apoya en el puerto — no se duplica. El secret SAP es outbound → cifrado en SOPS, descifrable en runtime, nunca bcrypt (al contrario que los secrets inbound de OAuthApplication).

### D8 — Cola interna BullMQ (no NATS)

BullMQ para el procesamiento interno (inbox→fetch→project) con reintentos, backoff, dead-letter y throttle. **Por qué:** es un *job queue* con justo esa semántica. **Alternativa descartada:** NATS — es un backbone de mensajería inter-servicio; habría que reconstruir retry/DLQ encima y añade un servidor; somos single-app por cliente (handoff in-process por DI, no red). **Dependencia nueva:** BullMQ. **Redis CONFIRMADO disponible en la infra** (Carlos, 2026-06-20) — `cache-manager` ya existe en `aurora-back` (por defecto in-memory), pero Redis está en infra, así que solo se añade la dependencia BullMQ + su módulo de cola. Riesgo de provisioning cerrado.

### D9 — Borrado = política del consumidor en `remove()`

El borrado no es una regla global; cada projector decide en su `remove()` (hard / soft / flag-inactivo / log-only). En SAP los maestros casi nunca se borran físicamente (se marcan con flag/bloqueo → llegan como `Changed`), así que los `Deleted` son poco frecuentes. El piloto BusinessPartner usará marcar-inactivo. No se monta mecanismo de soft-delete genérico en este slice.

**Matiz (SAP sí borra):** SAP emite eventos `Deleted` cuando un objeto se borra físicamente, y los manejamos vía `remove()`. Pero en maestros el borrado físico es raro (restringido si hay historial): la baja habitual es un **flag de borrado / bloqueo**, que llega como evento `Changed` con ese campo activado → se mapea en `project()` a una columna `active`/status de la réplica. Dos vías, ambas cubiertas: `remove()` para el borrado físico real (raro en maestros); `project()` para la desactivación común vía flag. El piloto implementa las dos.

**Concreción para BusinessPartner** (verificado contra `API_BUSINESS_PARTNER`): los flags reales son `BusinessPartnerIsBlocked` y `IsMarkedForArchiving` → `project()` mapea `active = !BusinessPartnerIsBlocked && !IsMarkedForArchiving`. Además, SAP **no confirma** un evento `Deleted` para el header de BusinessPartner (solo Created/Changed) → para BP, `remove()` es residual y la baja entra por `project()`. (Detalle completo en la referencia de memoria del shape OData.)

### D10 — Estrategia de test y runner

**TDD** (red→green→refactor) para toda la lógica hand-written: `KeyedHandlerRegistry`, el cliente SAP (mockeando OData: éxito, 429→retry, refresh de token), el composite handler de ingesta (dedup, persist, enqueue), el worker (fan-out, delete-sin-fetch, idempotencia) y el `BusinessPartnerProjector` (ACL + upsert + remove). Runner: **`pnpm --filter aurora-back test`** (scoped al fichero bajo prueba, no la suite entera). Los agregados generados por CLI NO se testean a mano (son artefactos de codegen). Limitación conocida: las clases decoradas con `@Auth` rompen en ts-jest por ESM → se testea el handler directo y el consumidor/resolver por code-review + smoke.

### D11 — Wiring de módulo (HR-FLOWS-001 + HR-MODULES-001)

El flujo de ingesta se registra por **barrel-and-spread** en el `<bc>.module.ts` generado; sin `<flow>.module.ts` dedicado ni módulo paralelo → **HR-MODULES-001 COMPLY**. El dispatch vive en un único composite handler; los transportes solo parsean y llaman → **HR-FLOWS-001 COMPLY**. NOTA: el transporte de entrada es un **consumidor de cola**, un tipo que HR-FLOWS-001 no enumera (solo REST/GraphQL) — se trata como extensión compatible (mismo principio composite-handler), materializada en un subdir `consumers/`. Es advisory, no bloqueante.

## Risks / Trade-offs

- **[Redis]** — RESUELTO (Carlos, 2026-06-20): Redis está disponible en la infra. Solo se añade la dependencia BullMQ + su configuración de conexión. Riesgo cerrado.
- **[Rate-limits de SAP no documentados]** → 429 impredecible. **Mitigación:** throttle global conservador (guía SAP ~15 llamadas síncronas en paralelo para un API concreto) + backoff; afinar empíricamente; SAP API Management como opción futura.
- **[HR-FLOWS-001 no contempla el transporte de cola]** → ambigüedad de estructura. **Mitigación:** subdir `consumers/` análogo a `controllers/`/`resolvers/`, manteniendo el composite handler; es extensión advisory, se documenta.
- **[Primitivo en `@aurora` = baseline de framework]** → los proyectos destino deben tenerlo. **Mitigación:** API tratada como v0 iterable hasta validarla con un 2º consumidor; versionado.
- **[Forma exacta del objeto OData de BusinessPartner]** → RESUELTO contra `API_BUSINESS_PARTNER` (V2): `A_BusinessPartner` (clave `BusinessPartner`), expands address+role, flags `BusinessPartnerIsBlocked`/`IsMarkedForArchiving`. **Mitigación restante:** confirmar campos finales contra el `$metadata` del S/4 del cliente.
- **[Precondición SAP-side externa]** → Event Mesh provisionado + suscripción + service key + acceso OAuth2 a OData. **Mitigación:** documentado como precondición; fuera del código (config, sin ABAP).

## Migration Plan

Cambio **aditivo**: BC nuevo, agregados nuevos, primitivo `@aurora` nuevo. Sin migración de datos.

Orden de despliegue: (1) provisionar Redis; (2) primitivo `@aurora` (`@Handler` + registry); (3) schema `blueprint/sap-integration/*.aurora.yaml` → `catalyst generate` (agregados); (4) cliente SAP + flujo de ingesta hand-written; (5) `@bridges` puerto + projector BusinessPartner + réplica Partner; (6) wiring y registro.

**Rollback:** el BC es inerte si no se registra ningún projector o no se conecta a Event Mesh — no procesa eventos, no afecta a nada existente. Si se abandona, se retira el BC + la dependencia BullMQ/Redis. No hay datos que revertir más allá de truncar la réplica.

## Open Questions

- **Redis** — RESUELTO (Carlos): disponible en la infra; se añade solo la dependencia BullMQ.
- **OData de BusinessPartner** — RESUELTO contra `API_BUSINESS_PARTNER` (OData V2): entity set `A_BusinessPartner`, clave `BusinessPartner`, expands `to_BusinessPartnerAddress`/`to_BusinessPartnerRole`, flags `BusinessPartnerIsBlocked`+`IsMarkedForArchiving`→`active`. Pendiente solo: confirmar campos finales contra el `$metadata` del S/4 del cliente.
- **Política `remove()` del piloto** — ¿marcar-inactivo (propuesto), borrado físico, o log-only? Decisión del modelo Partner.
- **API del primitivo `@aurora`** — opciones del decorator, matching exacto vs glob de claves; a validar durante `apply`.
- **Convención HR-FLOWS-001 para consumidores de cola** — formalizar el subdir `consumers/` (advisory; no bloquea este slice).
