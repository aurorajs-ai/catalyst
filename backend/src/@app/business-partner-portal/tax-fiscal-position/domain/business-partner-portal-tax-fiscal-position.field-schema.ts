/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-fiscal-position.aurora.yaml
 */
import { BusinessPartnerPortalFiscalPositionFieldSchema } from '@app/business-partner-portal/fiscal-position/domain/index.js';
import { BusinessPartnerPortalTaxFieldSchema } from '@app/business-partner-portal/tax/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for BusinessPartnerPortalTaxFiscalPosition, derived from cliter/business-partner-portal/tax-fiscal-position.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const BusinessPartnerPortalTaxFiscalPositionFieldSchema: FieldSchema[] = [
  {
    name: 'taxId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'tax',
    type: 'relation',
    cardinality: 'one',
    target: () => BusinessPartnerPortalTaxFieldSchema,
  },
  {
    name: 'fiscalPositionId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'fiscalPosition',
    type: 'relation',
    cardinality: 'one',
    target: () => BusinessPartnerPortalFiscalPositionFieldSchema,
  },
];
