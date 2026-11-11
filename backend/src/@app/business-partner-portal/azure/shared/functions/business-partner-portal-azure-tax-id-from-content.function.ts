import { businessPartnerPortalTinsMatch } from '@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-tin-keys.function.js';

// One optional separator between the characters of an id: «B-70000039», «B.70.000.039».
const SEPARATOR = '[-. ]?';
const DIGITS = `(?:${SEPARATOR}\\d){7}${SEPARATOR}`;
const CIF = `[ABCDEFGHJNPQRSUVW]${DIGITS}[0-9A-J]`;
const NIE = `[XYZ]${DIGITS}[A-Z]`;
const NIF = `\\d(?:${SEPARATOR}\\d){7}${SEPARATOR}[A-Z]`;

// The id must not be glued to a letter or digit on its left (an order reference such as `XB1234567`
// is not an id), but may follow a printed label glued to it («C.I.F.B70000039»): the label ends in
// a dot, never in a CIF letter followed by digits. An optional `ES` prefix is dropped.
const TAX_ID = new RegExp(
  `(?<![A-Z0-9])(?:ES${SEPARATOR})?(${CIF}|${NIE}|${NIF})(?![A-Z0-9])`,
  'g',
);

/**
 * Supplier tax id (CIF, NIF or NIE) found in the full text of the document, for when the OCR did
 * not return one as a field. It is only trusted when exactly ONE distinct id remains after
 * discarding the ids that are known not to be the supplier's (the customer id the OCR read and the
 * tin of the document's legal entity): with none, or with two or more, which one is the supplier's
 * is a guess, so it returns null. The same id printed twice counts once.
 *
 * @rule BR-BPP-SUPPLIER-DOCUMENT-025
 */
export function businessPartnerPortalAzureTaxIdFromContent(
  content: string | undefined,
  discardedTaxIds: readonly (string | null)[],
): string | null {
  if (!content) return null;

  const candidates = new Set<string>();

  for (const match of content.toUpperCase().matchAll(TAX_ID)) {
    const candidate = match[1]!.replace(/[-. ]/g, '');

    if (
      !discardedTaxIds.some((discarded) => businessPartnerPortalTinsMatch(candidate, discarded))
    ) {
      candidates.add(candidate);
    }
  }

  return candidates.size === 1 ? [...candidates][0]! : null;
}
