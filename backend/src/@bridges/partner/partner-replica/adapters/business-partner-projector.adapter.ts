import {
  PartnerCreatePartnerReplicaInput,
  PartnerUpdatePartnerReplicaByIdInput,
} from '@api/graphql.js';
import {
  PartnerCreatePartnerReplicaService,
  PartnerFindPartnerReplicaService,
  PartnerUpdatePartnerReplicaByIdService,
  PartnerUpdatePartnerReplicasService,
} from '@app/partner/partner-replica/index.js';
import { Handler } from '@aurora/modules/handler-registry/index.js';
import { QueryStatement, uuid } from '@aurorajs.dev/core-back';
import { SapEvent, SapEventProjector, SapFetchSpec } from '@bridges/sap-integration/sap-event/index.js';
import { Injectable, UnprocessableEntityException } from '@nestjs/common';

// ─── SAP BusinessPartner event type constants ─────────────────────────────────

const BP_CREATED = 'sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1';
const BP_CHANGED = 'sap.s4.beh.businesspartner.v1.BusinessPartner.Changed.v1';
const BP_DELETED = 'sap.s4.beh.businesspartner.v1.BusinessPartner.Deleted.v1';

// ─── ACL: internal shape types (validated at runtime) ─────────────────────────

interface SapAddressResult {
  CityName?: string | null;
  Country?: string | null;
}

interface SapBusinessPartnerRaw {
  BusinessPartner: string;
  BusinessPartnerFullName?: string | null;
  BusinessPartnerIsBlocked?: boolean | null;
  IsMarkedForArchiving?: boolean | null;
  to_BusinessPartnerAddress?: { results?: SapAddressResult[] } | null;
}

/**
 * Validates the OData response payload at runtime and returns a typed shape.
 * ACL boundary — HR-ACL-001 COMPLY: runtime type-guards replace static coercions.
 *
 * A missing BusinessPartner key is a hard error — we cannot upsert without the
 * natural key of the replica. All other fields are optional/nullable.
 *
 * @throws UnprocessableEntityException if validation fails before any upsert.
 */
function parseBusinessPartner(raw: unknown): SapBusinessPartnerRaw {
  if (raw === null || raw === undefined || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new UnprocessableEntityException('SAP BusinessPartner ACL: raw payload is not an object');
  }

  const obj = raw as Record<string, unknown>;

  if (typeof obj['BusinessPartner'] !== 'string' || obj['BusinessPartner'].trim() === '') {
    throw new UnprocessableEntityException(
      'SAP BusinessPartner ACL: required field BusinessPartner is missing or empty',
    );
  }

  // Extract optional address block defensively
  let addressResults: SapAddressResult[] | undefined;
  const addressBlock = obj['to_BusinessPartnerAddress'];
  if (
    addressBlock !== null &&
    addressBlock !== undefined &&
    typeof addressBlock === 'object' &&
    !Array.isArray(addressBlock)
  ) {
    const block = addressBlock as Record<string, unknown>;
    if (Array.isArray(block['results'])) {
      addressResults = block['results'] as SapAddressResult[];
    }
  }

  return {
    BusinessPartner: obj['BusinessPartner'] as string,
    BusinessPartnerFullName:
      typeof obj['BusinessPartnerFullName'] === 'string' ? obj['BusinessPartnerFullName'] : null,
    BusinessPartnerIsBlocked:
      typeof obj['BusinessPartnerIsBlocked'] === 'boolean' ? obj['BusinessPartnerIsBlocked'] : null,
    IsMarkedForArchiving:
      typeof obj['IsMarkedForArchiving'] === 'boolean' ? obj['IsMarkedForArchiving'] : null,
    to_BusinessPartnerAddress: addressResults ? { results: addressResults } : null,
  };
}

// ─── Projector ────────────────────────────────────────────────────────────────

/**
 * Projects SAP BusinessPartner events into the local PartnerReplica aggregate.
 *
 * Location: @bridges/partner/ — HR-BRIDGES-002 COMPLY (adapter in consumer BC territory).
 *
 * DI: injects @app/partner services directly (intra-BC: both @bridges/partner/ and
 * @app/partner/ belong to the same partner BC). The zero-leak pattern registers this
 * adapter in PartnerModule and exports it; BridgesModule wires it to the
 * SAP_EVENT_PROJECTOR_TOKEN via useExisting.
 *
 * Idempotency (D3): project() uses find-then-create/update instead of a blind upsert
 * to guarantee deterministic behaviour on retries. A blind upsert with a fresh uuid()
 * PK on each call can violate the UNIQUE(businessPartner) constraint on PostgreSQL if
 * two concurrent retries race — one INSERT sees the conflict on `id` (the PK), not on
 * `businessPartner`, and throws instead of updating. The find-then-create/update path
 * is unambiguous: if the row already exists it is always updated in-place.
 */
@Handler(BP_CREATED, BP_CHANGED, BP_DELETED)
@Injectable()
export class BusinessPartnerProjectorAdapter implements SapEventProjector {
  readonly handles = [BP_CREATED, BP_CHANGED, BP_DELETED];

  constructor(
    private readonly findService: PartnerFindPartnerReplicaService,
    private readonly createService: PartnerCreatePartnerReplicaService,
    private readonly updateByIdService: PartnerUpdatePartnerReplicaByIdService,
    private readonly updateService: PartnerUpdatePartnerReplicasService,
  ) {}

  fetchSpec(event: SapEvent): SapFetchSpec {
    const businessPartnerKey = event.data['BusinessPartner'];
    if (typeof businessPartnerKey !== 'string' && typeof businessPartnerKey !== 'number') {
      throw new UnprocessableEntityException(
        'SAP event is missing a string or number "BusinessPartner" key in its data payload.',
      );
    }

    return {
      service: 'API_BUSINESS_PARTNER',
      entitySet: 'A_BusinessPartner',
      key: { BusinessPartner: String(businessPartnerKey) },
      expand: ['to_BusinessPartnerAddress', 'to_BusinessPartnerRole'],
      odataVersion: 'v2',
    };
  }

  async project(raw: unknown, _event: SapEvent): Promise<void> {
    // ACL validation — throws before any DB mutation if validation fails (HR-ACL-001)
    const bp = parseBusinessPartner(raw);

    const firstAddress = bp.to_BusinessPartnerAddress?.results?.[0] ?? null;

    const fields = {
      businessPartner: bp.BusinessPartner,
      name: bp.BusinessPartnerFullName ?? null,
      active: !(bp.BusinessPartnerIsBlocked ?? false) && !(bp.IsMarkedForArchiving ?? false),
      addressCity: firstAddress?.CityName ?? null,
      addressCountry: firstAddress?.Country ?? null,
      syncedAt: new Date().toISOString(),
    };

    // Idempotent upsert: look up the existing row first to reuse its PK.
    // This avoids the race condition where a fresh uuid() PK on retry can hit
    // the UNIQUE(businessPartner) constraint with an INSERT instead of an UPDATE.
    const existing = await this.findService.main({
      where: { businessPartner: { eq: bp.BusinessPartner } },
    });

    if (existing) {
      const updatePayload: PartnerUpdatePartnerReplicaByIdInput = { id: existing.id, ...fields };
      await this.updateByIdService.main(updatePayload);
    } else {
      const createPayload: PartnerCreatePartnerReplicaInput = { id: uuid(), ...fields };
      await this.createService.main(createPayload);
    }
  }

  async remove(key: string, _event: SapEvent): Promise<void> {
    // Mark-inactive policy (D9): SAP BP Deleted → set active=false in the local replica.
    // No OData call — the entity does not exist in SAP when remove() is called.
    const updatePayload = { active: false };
    const queryStatement: QueryStatement = { where: { businessPartner: { eq: key } } };

    await this.updateService.main(updatePayload, queryStatement);
  }
}
