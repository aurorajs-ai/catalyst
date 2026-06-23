/**
 * DI injection token that marks the HR-BRIDGES-001 cross-BC seam between the
 * sap-integration BC (consumer) and the projector adapters in supplier BCs.
 *
 * RUNTIME DISPATCH PATH:
 *   Projectors are discovered at boot via @Handler decorators and registered in
 *   KeyedHandlerRegistry. SapSyncWorker calls registry.resolveAll(event.type) for
 *   fan-out — NOT NestJS multi-provider injection. This token is therefore NOT the
 *   dispatch mechanism at runtime.
 *
 * PURPOSE OF THIS TOKEN:
 *   It is the architectural seam marker: BridgesModule registers each projector
 *   adapter under this token via `useExisting` so the adapter is a known, named
 *   provider in the DI container. This keeps the cross-BC contract explicit and
 *   allows direct injection by token when a single projector lookup is needed.
 *   The token is available for future use cases (e.g. admin endpoints that need
 *   to list all registered projectors by port).
 *
 * HOW BRIDGES WIRES IT:
 *   BridgesModule registers: { provide: SAP_EVENT_PROJECTOR_TOKEN, useExisting: <AdapterClass> }
 *   Additional projectors get their own bridge entry pointing to their own adapter.
 *   See @bridges/providers/business-partner-projector.bridge.ts for the live example.
 */
export const SAP_EVENT_PROJECTOR_TOKEN = Symbol('SAP_EVENT_PROJECTOR_TOKEN');
