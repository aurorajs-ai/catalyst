import type { SapEvent, SapFetchSpec } from './sap-event-projector.types.js';

/**
 * Port contract for SAP event projectors (D6).
 *
 * Each projector is responsible for:
 *  1. Declaring which SAP event types it handles.
 *  2. Providing the OData fetch specification for those events.
 *  3. Projecting (upsert) a SAP payload into its local replica — ACL validation included.
 *  4. Handling soft/hard removal of entities when a Deleted event arrives.
 *
 * The port lives in @bridges/sap-integration/ (consumer territory for the worker),
 * adapters live in @bridges/<consumer-bc>/ — HR-BRIDGES-001 COMPLY.
 *
 * This file imports NOTHING from @app or any BC — HR-PORTS-001 COMPLY.
 */
export interface SapEventProjector {
  /** SAP CloudEvent types this projector handles. */
  readonly handles: string[];

  /**
   * Returns the OData fetch specification needed to retrieve the full entity
   * that this event references. Called BEFORE the HTTP fetch (worker needs it
   * to merge specs when multiple projectors handle the same event type).
   */
  fetchSpec(event: SapEvent): SapFetchSpec;

  /**
   * Applies the SAP payload to the local replica.
   *
   * The `raw` parameter is typed `unknown` to enforce ACL validation inside the
   * implementation: each projector must parse and validate `raw` with runtime
   * type guards or a schema validator (e.g. zod) before accessing its fields.
   *
   * @param raw - The deserialized OData response body.
   * @param event - The originating SAP CloudEvent.
   */
  project(raw: unknown, event: SapEvent): Promise<void>;

  /**
   * Applies the deletion/inactivation policy for a Deleted event.
   * Each projector decides its own policy (hard delete, soft delete, mark-inactive).
   *
   * @param key - The SAP entity key (extracted from event.data).
   * @param event - The originating SAP CloudEvent.
   */
  remove(key: string, event: SapEvent): Promise<void>;
}
