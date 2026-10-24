import { BusinessPartnerKeysEnum } from '@api/business-partner-portal/shared/types/index.js';
// Leaf paths, like the other invoice services the identification pipeline reaches: a barrel import
// would close the require cycle documented in shared/purchase-invoice-extraction/index.ts.
import { BusinessPartnerPortalGetExtractionFieldsService } from '@app/business-partner-portal/extraction-field/application/get/business-partner-portal-get-extraction-fields.service.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import type { HandlerMeta } from '@aurorajs.dev/core-back';
import {
  IToolsKeyValueConfig,
  TOOLS_KEY_VALUE_CONFIG,
} from '@bridges/tools/key-value/ports/index.js';
import { Inject, Injectable } from '@nestjs/common';
import { BusinessPartnerPortalExtractionProfileService } from '../services/business-partner-portal-extraction-profile.service.js';
import { businessPartnerPortalDecideExtractionStepTwo } from './business-partner-portal-decide-extraction-step-two.function.js';
import type { BusinessPartnerPortalExtractionStepTwoDecision } from './business-partner-portal-extraction-step-two-decision.types.js';
import type { BusinessPartnerPortalExtractionStepTwoSnapshot } from './business-partner-portal-extraction-step-two-values.types.js';

export interface BusinessPartnerPortalExtractionStepTwoDecisionResult {
  decision: BusinessPartnerPortalExtractionStepTwoDecision;
  /** The stored `extractedData` the decision read; null for an invoice that has none. */
  snapshot: BusinessPartnerPortalExtractionStepTwoSnapshot | null;
}

/**
 * Gathers what the step 2 decision needs from persisted data (the effective profile, the whole
 * dictionary, the stored snapshot and the key-value threshold) and applies the pure decision. Used
 * twice with the same inputs: by the shared extraction routing routine, to decide whether the
 * invoice goes to `EXTENDING` (step 2 needed) or `EXTRACTED`, and by the step 2 context service,
 * to rebuild the fields the job must read on every attempt.
 *
 * @rule BR-BPP-PARTNER-EXTRACTION-FIELD-001
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-046
 */
@Injectable()
export class BusinessPartnerPortalExtractionStepTwoDecisionService {
  constructor(
    private readonly findInvoiceService: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
    private readonly profileService: BusinessPartnerPortalExtractionProfileService,
    private readonly getExtractionFieldsService: BusinessPartnerPortalGetExtractionFieldsService,
    @Inject(TOOLS_KEY_VALUE_CONFIG) private readonly keyValueConfig: IToolsKeyValueConfig,
  ) {}

  async main(
    invoiceId: string,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalExtractionStepTwoDecisionResult> {
    const invoice = await this.findInvoiceService.main(invoiceId, {}, handlerMeta);
    const snapshot = toSnapshot(invoice.extractedData, invoiceId);
    const profile = await this.profileService.main(invoiceId, handlerMeta);
    const dictionary = await this.getExtractionFieldsService.main(
      undefined,
      undefined,
      handlerMeta,
    );
    const confidenceThreshold = await this.keyValueConfig.getKeyValue(
      BusinessPartnerKeysEnum.BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_CONFIDENCE_THRESHOLD,
    );

    return {
      decision: businessPartnerPortalDecideExtractionStepTwo({
        profile,
        dictionary,
        extractedData: snapshot,
        confidenceThreshold,
      }),
      snapshot,
    };
  }
}

// `extractedData` is jsonb: narrowed here with a guard, never cast. A malformed one fails visibly
// instead of being read as "no snapshot", which would silently disable the low-confidence trigger.
function toSnapshot(
  value: unknown,
  invoiceId: string,
): BusinessPartnerPortalExtractionStepTwoSnapshot | null {
  if (value === null || value === undefined) {
    return null;
  }

  if (isSnapshot(value)) {
    return value;
  }

  throw new Error(
    `The extractedData of purchase invoice ${invoiceId} does not have its expected shape.`,
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isSnapshot(value: unknown): value is BusinessPartnerPortalExtractionStepTwoSnapshot {
  return (
    isRecord(value) &&
    isRecord(value.header) &&
    isRecord(value.header.confidence) &&
    Array.isArray(value.positions) &&
    value.positions.every(
      (entry) => isRecord(entry) && isRecord(entry.position) && isRecord(entry.confidence),
    ) &&
    (value.extraFields === undefined || Array.isArray(value.extraFields))
  );
}
