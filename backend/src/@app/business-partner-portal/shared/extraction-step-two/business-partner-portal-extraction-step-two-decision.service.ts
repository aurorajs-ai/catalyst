// Leaf paths, like the other invoice services the identification pipeline reaches: a barrel import
// would close the require cycle documented in shared/purchase-invoice-extraction/index.ts.
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import type { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { BusinessPartnerPortalExtractionProfileService } from '../services/business-partner-portal-extraction-profile.service.js';
import { businessPartnerPortalDecideExtractionStepTwo } from './business-partner-portal-decide-extraction-step-two.function.js';
import { BusinessPartnerPortalExtractionDoubtReaderService } from './business-partner-portal-extraction-doubt-reader.service.js';
import type { BusinessPartnerPortalExtractionStepTwoDecision } from './business-partner-portal-extraction-step-two-decision.types.js';
import type { BusinessPartnerPortalExtractionStepTwoSnapshot } from './business-partner-portal-extraction-step-two-values.types.js';

export interface BusinessPartnerPortalExtractionStepTwoDecisionResult {
  decision: BusinessPartnerPortalExtractionStepTwoDecision;
  /** The stored `extractedData` the decision read; null for an invoice that has none. */
  snapshot: BusinessPartnerPortalExtractionStepTwoSnapshot | null;
}

/**
 * Gathers what the step 2 decision needs from persisted data (the effective profile, the stored
 * snapshot, the document classification and `doubtAcceptedAt`) and applies the pure decision. Used
 * twice with the same inputs: by the shared extraction routing routine, to decide whether the
 * invoice goes to `EXTENDING` (step 2 needed) or `EXTRACTED`, and by the step 2 context service,
 * to rebuild what the job must ask on every attempt. The doubt is open while the linked document
 * is `DOUBTFUL` and nobody accepted it (`doubtAcceptedAt` null).
 *
 * @rule BR-BPP-PARTNER-EXTRACTION-FIELD-001
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-017
 */
@Injectable()
export class BusinessPartnerPortalExtractionStepTwoDecisionService {
  constructor(
    private readonly findInvoiceService: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
    private readonly profileService: BusinessPartnerPortalExtractionProfileService,
    private readonly doubtReader: BusinessPartnerPortalExtractionDoubtReaderService,
  ) {}

  async main(
    invoiceId: string,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalExtractionStepTwoDecisionResult> {
    const invoice = await this.findInvoiceService.main(invoiceId, {}, handlerMeta);
    const snapshot = toSnapshot(invoice.extractedData, invoiceId);
    const profile = await this.profileService.main(invoiceId, handlerMeta);
    const { isDoubtful } = await this.doubtReader.main(invoiceId, handlerMeta);
    const isDoubtOpen = isDoubtful && !invoice.doubtAcceptedAt;

    return {
      decision: businessPartnerPortalDecideExtractionStepTwo({
        profile,
        extractedData: snapshot,
        isDoubtOpen,
      }),
      snapshot,
    };
  }
}

// `extractedData` is jsonb: narrowed here with a guard, never cast. A malformed one fails visibly
// instead of being read as "no snapshot", which would silently ask for everything again.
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

// A snapshot from before confidence was removed carries `confidence` keys and one from before the
// doubt reasons and the step 2 record carries neither: both read the same, nobody checks those keys.
function isSnapshot(value: unknown): value is BusinessPartnerPortalExtractionStepTwoSnapshot {
  return (
    isRecord(value) &&
    isRecord(value.header) &&
    Array.isArray(value.positions) &&
    value.positions.every((entry) => isRecord(entry) && isRecord(entry.position)) &&
    (value.extraFields === undefined || Array.isArray(value.extraFields)) &&
    (value.doubtReasons === undefined || Array.isArray(value.doubtReasons)) &&
    (value.stepTwo === undefined || isStepTwoRecord(value.stepTwo))
  );
}

function isStepTwoRecord(value: unknown): boolean {
  return (
    isRecord(value) && Array.isArray(value.readFields) && typeof value.isReconciled === 'boolean'
  );
}
