import type {
  BusinessPartnerPortalCreatePurchaseInvoicePositionInput,
  BusinessPartnerPortalCreatePurchaseInvoicePositionTaxInput,
  BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownInput,
} from '@api/graphql.js';
import { Obj } from '@aurorajs.dev/core-back';
import {
  businessPartnerPortalPurchaseInvoiceBreakdownKey,
  type BusinessPartnerPortalDerivedPositionTax,
  type BusinessPartnerPortalDerivedTaxBreakdown,
} from './business-partner-portal-derive-purchase-invoice-review.function.js';

/** Stored rows with numeric columns already converted to numbers by the caller. */
export interface BusinessPartnerPortalPurchaseInvoiceReviewStoredRows {
  positions: {
    id: string;
    positionNumber: number;
    description: string;
    positionTotal: number;
  }[];
  positionTaxes: {
    id: string;
    purchaseInvoicePositionId: string;
    taxId: string | null;
    label: string | null;
    percentage: number | null;
    amount: number | null;
  }[];
  breakdowns: {
    id: string;
    taxId: string | null;
    label: string | null;
    percentage: number | null;
    base: number | null;
    amount: number | null;
  }[];
}

export interface BusinessPartnerPortalPurchaseInvoiceReviewWritePlanInput {
  invoiceId: string;
  stored: BusinessPartnerPortalPurchaseInvoiceReviewStoredRows;
  desired: {
    /** In grid order: the index is the stored `positionNumber`. */
    positions: {
      id: string;
      description: string;
      positionTotal: number;
      taxes: BusinessPartnerPortalDerivedPositionTax[];
    }[];
    taxBreakdowns: BusinessPartnerPortalDerivedTaxBreakdown[];
  };
  newId: () => string;
}

type Delta<T> = { id: string } & Partial<T>;

/**
 * Everything a review save writes to the lines, line taxes and breakdown, grouped in the order the
 * executor applies them: children before parents on deletion (breakdown, taxes, lines), parents
 * before children on creation (lines, taxes, breakdown).
 */
export interface BusinessPartnerPortalPurchaseInvoiceReviewWritePlan {
  deleteBreakdownIds: string[];
  deletePositionTaxIds: string[];
  deletePositionIds: string[];
  createPositions: BusinessPartnerPortalCreatePurchaseInvoicePositionInput[];
  updatePositions: Delta<{ positionNumber: number; description: string; positionTotal: number }>[];
  createPositionTaxes: BusinessPartnerPortalCreatePurchaseInvoicePositionTaxInput[];
  updatePositionTaxes: Delta<{
    taxId: string | null;
    label: string | null;
    percentage: number | null;
    amount: number | null;
  }>[];
  createBreakdowns: BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownInput[];
  updateBreakdowns: Delta<{
    taxId: string | null;
    percentage: number | null;
    base: number | null;
    amount: number | null;
  }>[];
}

/**
 * The persistence delta of one stored row (HR-PERSISTENCE-001): only the keys whose value differs,
 * each with its complete value, or `null` when nothing changed.
 */
function delta<T extends Record<string, unknown>>(
  id: string,
  desired: T,
  stored: Record<string, unknown>,
): Delta<T> | null {
  const changes = Obj.diffAtomic(desired, stored) as Partial<T>;

  return Object.keys(changes).length > 0 ? { id, ...changes } : null;
}

/**
 * Plans the writes that make the stored lines, line taxes and breakdown equal the derived review
 * (design D4): lines and taxes are matched by the client-generated id, breakdown rows by key, so a
 * matched row keeps its id. A matched breakdown row keeps its stored label; a line tax takes the
 * label of the derivation (NULL for a catalog tax, the stored one for an unmatched read). A removed
 * line takes its taxes with it, whether or not the payload mentions them. A new line stores the
 * defaults of the fields the screen does not edit (quantity 1, unit price 0, no discount); its
 * `subtotal` (quantity x unit price in the column) is its printed amount, as the extraction does
 * for a line without quantity and unit price.
 */
export function businessPartnerPortalBuildPurchaseInvoiceReviewWritePlan({
  invoiceId,
  stored,
  desired,
  newId,
}: BusinessPartnerPortalPurchaseInvoiceReviewWritePlanInput): BusinessPartnerPortalPurchaseInvoiceReviewWritePlan {
  const storedPositionById = new Map(stored.positions.map((row) => [row.id, row]));
  const storedTaxById = new Map(stored.positionTaxes.map((row) => [row.id, row]));
  const desiredPositionIds = new Set(desired.positions.map(({ id }) => id));

  const deletePositionIds = stored.positions
    .filter(({ id }) => !desiredPositionIds.has(id))
    .map(({ id }) => id);
  const desiredTaxIds = new Set(
    desired.positions.flatMap(({ taxes }) => taxes.map(({ id }) => id)),
  );
  // Taxes of removed lines go too, and so do the stored taxes a kept line no longer carries.
  const deletePositionTaxIds = stored.positionTaxes
    .filter(({ id }) => !desiredTaxIds.has(id))
    .map(({ id }) => id);

  const createPositions: BusinessPartnerPortalPurchaseInvoiceReviewWritePlan['createPositions'] =
    [];
  const updatePositions: BusinessPartnerPortalPurchaseInvoiceReviewWritePlan['updatePositions'] =
    [];
  const createPositionTaxes: BusinessPartnerPortalPurchaseInvoiceReviewWritePlan['createPositionTaxes'] =
    [];
  const updatePositionTaxes: BusinessPartnerPortalPurchaseInvoiceReviewWritePlan['updatePositionTaxes'] =
    [];

  desired.positions.forEach((position, index) => {
    const positionNumber = index + 1;
    const storedPosition = storedPositionById.get(position.id);

    if (storedPosition) {
      const change = delta(
        position.id,
        {
          positionNumber,
          description: position.description,
          positionTotal: position.positionTotal,
        },
        storedPosition,
      );

      if (change) updatePositions.push(change);
    } else {
      createPositions.push({
        id: position.id,
        purchaseInvoiceHeaderId: invoiceId,
        positionNumber,
        description: position.description,
        quantity: 1,
        unitPrice: 0,
        discountPercent: 0,
        discountAmount: 0,
        subtotal: position.positionTotal,
        positionTotal: position.positionTotal,
      });
    }

    for (const tax of position.taxes) {
      const storedTax = storedTaxById.get(tax.id);
      const values = {
        taxId: tax.taxId,
        label: tax.label,
        percentage: tax.percentage,
        amount: tax.amount,
      };

      if (storedTax) {
        const change = delta(tax.id, values, storedTax);

        if (change) updatePositionTaxes.push(change);
      } else {
        createPositionTaxes.push({ id: tax.id, purchaseInvoicePositionId: position.id, ...values });
      }
    }
  });

  const storedBreakdownByKey = new Map<string, (typeof stored.breakdowns)[number]>();
  const duplicateBreakdownIds: string[] = [];

  for (const row of stored.breakdowns) {
    const key = businessPartnerPortalPurchaseInvoiceBreakdownKey(row.taxId, row.percentage);

    if (storedBreakdownByKey.has(key)) duplicateBreakdownIds.push(row.id);
    else storedBreakdownByKey.set(key, row);
  }

  const desiredKeys = new Set(desired.taxBreakdowns.map(({ key }) => key));
  const deleteBreakdownIds = [
    ...[...storedBreakdownByKey].filter(([key]) => !desiredKeys.has(key)).map(([, row]) => row.id),
    ...duplicateBreakdownIds,
  ];
  const createBreakdowns: BusinessPartnerPortalPurchaseInvoiceReviewWritePlan['createBreakdowns'] =
    [];
  const updateBreakdowns: BusinessPartnerPortalPurchaseInvoiceReviewWritePlan['updateBreakdowns'] =
    [];

  for (const row of desired.taxBreakdowns) {
    const storedRow = storedBreakdownByKey.get(row.key);

    if (storedRow) {
      const change = delta(
        storedRow.id,
        { taxId: row.taxId, percentage: row.percentage, base: row.base, amount: row.amount },
        storedRow,
      );

      if (change) updateBreakdowns.push(change);
    } else {
      createBreakdowns.push({
        id: newId(),
        purchaseInvoiceHeaderId: invoiceId,
        taxId: row.taxId,
        label: row.label,
        percentage: row.percentage,
        base: row.base,
        amount: row.amount,
      });
    }
  }

  return {
    deleteBreakdownIds,
    deletePositionTaxIds,
    deletePositionIds,
    createPositions,
    updatePositions: updatePositions,
    createPositionTaxes,
    updatePositionTaxes: updatePositionTaxes,
    createBreakdowns,
    updateBreakdowns: updateBreakdowns,
  };
}
