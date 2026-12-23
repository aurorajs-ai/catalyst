import { BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_FIXED_VALUE_TYPES as VALUE_TYPES } from '@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-field-values.function.js';
import type { BusinessPartnerPortalPurchaseInvoiceExtractedData } from '@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.js';
import type { ToolsAgentValues } from '@bridges/tools/agent/index.js';

import type { BusinessPartnerPortalInvoiceFieldsAgentOutput } from '../../invoice-fields.agent.js';
import {
  businessPartnerPortalHasReadLines,
  businessPartnerPortalIsSameValue as isSame,
  type BusinessPartnerPortalAcceptedInvoice,
} from './business-partner-portal-final-values.function.js';

export interface BusinessPartnerPortalStepTwoFinalValuesInput {
  snapshot: BusinessPartnerPortalPurchaseInvoiceExtractedData;
  invoice: BusinessPartnerPortalAcceptedInvoice;
  /** The keys of the active custom field definitions, and which of them are ENCRYPTED. */
  customFieldKeys: { all: readonly string[]; encrypted: readonly string[] };
}

// A person does not write these: the supplier and legal entity masters do, or a review save.
const COLUMNS_CODE_WRITES: ReadonlySet<string> = new Set([
  'supplierLegalName',
  'supplierTin',
  'supplierAddressLine1',
  'supplierAddressLine2',
  'supplierCity',
  'supplierPostalCode',
  'supplierProvince',
  'supplierCountryCode',
  'legalEntityTin',
  'subtotal',
  'taxAmount',
  'totalAmount',
  'positionTotal',
]);

/**
 * The values of an approved invoice in the shape of the step 2 agents, or null when nothing can be
 * compared. The answer of the run is not kept by the portal, so only one thing is certain: a value
 * the run wrote that is now another one was corrected by a person. The lists of an answer are
 * compared whole, so every asked field is named, with a value only in that case. The doubt review
 * of `invoice-review` is not sent: which entries it answered is not known.
 */
export function businessPartnerPortalToStepTwoFinalValues({
  snapshot,
  invoice,
  customFieldKeys,
}: BusinessPartnerPortalStepTwoFinalValuesInput): ToolsAgentValues<BusinessPartnerPortalInvoiceFieldsAgentOutput> | null {
  const [reading, ...more] = snapshot.readings.filter(({ step }) => step === 'STEP_TWO');
  const requested = snapshot.stepTwo?.requested ?? [];
  // `stepTwo.requested` adds up every run, so it names the asked fields of a run only when one ran.
  if (!reading || more.length > 0) return null;
  // Without its definition a custom field may be an ENCRYPTED one, which no model was asked.
  if (
    requested.some(({ origin, code }) => origin === 'CUSTOM' && !customFieldKeys.all.includes(code))
  ) {
    return null;
  }

  const replaced = new Set(reading.replacedFields);
  const codesOf = (scope: 'HEADER' | 'LINE') =>
    new Map(
      requested
        .filter(
          (field) =>
            field.scope === scope &&
            !(field.origin === 'CUSTOM' && customFieldKeys.encrypted.includes(field.code)),
        )
        .map(({ code, origin }) => [code, origin]),
    );
  const field = (
    scope: 'HEADER' | 'LINE',
    [code, origin]: [string, string],
    path: string,
    stored: unknown,
    read: unknown,
  ) => {
    const type = origin === 'FIXED' ? VALUE_TYPES[scope][code] : undefined;
    if (!type || COLUMNS_CODE_WRITES.has(code) || !replaced.has(path)) return { code };
    const comparable = (value: unknown) =>
      type === 'NUMBER' && value !== null && value !== undefined ? Number(value) : value;
    if (isSame(comparable(stored), comparable(read))) return { code };
    const value = comparable(stored);

    return { code, value: value === null || value === undefined ? null : String(value) };
  };

  const headerCodes = [...codesOf('HEADER')];
  const lineCodes = [...codesOf('LINE')];
  const read = snapshot.header as unknown as Record<string, unknown>;
  const header = headerCodes.map((entry) =>
    field('HEADER', entry, entry[0], invoice.header[entry[0]], read[entry[0]]),
  );
  const positions = snapshot.positions as unknown as { position: Record<string, unknown> }[];
  const lines =
    lineCodes.length > 0 && businessPartnerPortalHasReadLines(positions, invoice)
      ? invoice.positions.map((stored, index) => ({
          positionNumber: stored.positionNumber,
          fields: lineCodes.map((entry) =>
            field(
              'LINE',
              entry,
              `positions[${stored.positionNumber}].${entry[0]}`,
              stored[entry[0]],
              positions[index]!.position[entry[0]],
            ),
          ),
        }))
      : [];

  if (header.length === 0 && lines.length === 0) return null;

  return {
    ...(header.length > 0 && { header }),
    ...(lines.length > 0 && { lines }),
  };
}
