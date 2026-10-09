/**
 * Shared contract types for the SAP event projection pipeline.
 *
 * Derived from CloudEvents 1.0 (SAP Event Mesh delivers notification-only envelopes:
 * type + key of the changed object, never the full object).
 *
 * Import these types using `import type` from `@app/` code so that the edge remains
 * type-only at runtime (no circular dependency: @bridges imports nothing from @app).
 */

/**
 * Represents a CloudEvents-derived SAP event envelope.
 * The `data` field carries only the key fields (notification-only model — D1/D2).
 */
export interface SapEvent {
  /** CloudEvent unique identifier — used as idempotency key (D3). */
  id: string;
  /** CloudEvent type (e.g. "sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1"). */
  type: string;
  /** CloudEvent timestamp (ISO 8601). */
  time: string;
  /** CloudEvent source (SAP Event Mesh topic reference). */
  source: string;
  /** Key fields of the changed SAP object (notification-only — not the full payload). */
  data: Record<string, unknown>;
}

/**
 * Specification of an OData fetch that a projector needs to materialise its replica.
 *
 * V2 vs V4 differences:
 *   - V2: key formatted as EntitySet(Key='value'), `$format=json`
 *   - V4: key formatted as EntitySet(value), no `$format`
 */
export interface SapFetchSpec {
  /** OData service name (e.g. "API_BUSINESS_PARTNER"). */
  service: string;
  /** OData entity set name (e.g. "A_BusinessPartner"). */
  entitySet: string;
  /** Key-value pairs that identify the entity (e.g. `{ BusinessPartner: "1000667" }`). */
  key: Record<string, string>;
  /** Navigation properties to expand (e.g. ["to_BusinessPartnerAddress"]). */
  expand?: string[];
  /** Properties to project in the response. */
  select?: string[];
  /** OData protocol version — defaults to "v2" when omitted. */
  odataVersion?: 'v2' | 'v4';
}
