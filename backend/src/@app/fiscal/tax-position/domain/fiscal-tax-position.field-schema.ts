/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-position.module.yaml
 */
import { FiscalPositionFieldSchema } from '@app/fiscal/position/domain/index.js';
import { FiscalTaxFieldSchema } from '@app/fiscal/tax/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for FiscalTaxPosition, derived from blueprint/fiscal/tax-position.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const FiscalTaxPositionFieldSchema: FieldSchema[] = [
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
    target: () => FiscalTaxFieldSchema,
  },
  {
    name: 'positionId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'position',
    type: 'relation',
    cardinality: 'one',
    target: () => FiscalPositionFieldSchema,
  },
];
