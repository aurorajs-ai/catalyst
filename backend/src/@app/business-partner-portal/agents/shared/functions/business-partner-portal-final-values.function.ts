/** An invoice as it is when it is approved. A numeric column arrives as text. */
export interface BusinessPartnerPortalAcceptedInvoice {
  header: Readonly<Record<string, unknown>>;
  /** Ordered by `positionNumber`. */
  positions: readonly (Readonly<Record<string, unknown>> & {
    positionNumber: number;
    taxes?: readonly { percentage?: unknown }[];
  })[];
  /** Ordered as they were created. */
  taxBreakdowns?: readonly Readonly<Record<string, unknown>>[];
}

/** A value of the answer or of a column, so that both can be compared: "" is no value. */
export function businessPartnerPortalIsSameValue(left: unknown, right: unknown): boolean {
  const isEmpty = (value: unknown) => value === null || value === undefined || value === '';
  if (isEmpty(left) || isEmpty(right)) return isEmpty(left) && isEmpty(right);
  if (typeof left === 'number' || typeof right === 'number') {
    return Math.abs(Number(left) - Number(right)) < 1e-6;
  }

  return left === right;
}

/**
 * Whether the invoice still has the lines of the first reading, in their order: as many, and each
 * one with its read description or net amount. A save renumbers the lines, so the number alone
 * does not tell a line that was deleted and another one added.
 */
export function businessPartnerPortalHasReadLines(
  read: readonly { position: Readonly<Record<string, unknown>> }[],
  { positions }: BusinessPartnerPortalAcceptedInvoice,
): boolean {
  return (
    positions.length === read.length &&
    positions.every(
      (stored, index) =>
        stored.positionNumber === index + 1 &&
        ['description', 'positionTotal'].some((column) =>
          businessPartnerPortalIsSameValue(stored[column], read[index]!.position[column]),
        ),
    )
  );
}
