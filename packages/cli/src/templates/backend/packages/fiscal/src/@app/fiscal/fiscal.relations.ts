/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal
 */
import { fiscalPositionTable } from '@app/fiscal/position/index.js';
import { fiscalTaxGroupTable } from '@app/fiscal/tax-group/index.js';
import { fiscalTaxPositionTable } from '@app/fiscal/tax-position/index.js';
import { fiscalTaxTable } from '@app/fiscal/tax/index.js';
import { defineRelations } from 'drizzle-orm';

export const fiscalSchema = {
  fiscalTaxGroup: fiscalTaxGroupTable,
  fiscalPosition: fiscalPositionTable,
  fiscalTax: fiscalTaxTable,
  fiscalTaxPosition: fiscalTaxPositionTable,
};

export const fiscalRelations = defineRelations(fiscalSchema, (r) => ({
  fiscalTaxGroup: {},
  fiscalPosition: {},
  fiscalTax: {
    taxGroup: r.one.fiscalTaxGroup({
      from: r.fiscalTax.taxGroupId,
      to: r.fiscalTaxGroup.id,
    }),
    positions: r.many.fiscalPosition({
      from: r.fiscalTax.id.through(r.fiscalTaxPosition.taxId),
      to: r.fiscalPosition.id.through(r.fiscalTaxPosition.positionId),
    }),
  },
  fiscalTaxPosition: {
    tax: r.one.fiscalTax({
      from: r.fiscalTaxPosition.taxId,
      to: r.fiscalTax.id,
    }),
    position: r.one.fiscalPosition({
      from: r.fiscalTaxPosition.positionId,
      to: r.fiscalPosition.id,
    }),
  },
}));
