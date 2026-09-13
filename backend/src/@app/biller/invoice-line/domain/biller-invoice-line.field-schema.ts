/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice-line.aurora.yaml
 */
import { BillerDeviceFieldSchema } from '@app/biller/device/domain';
import { BillerInvoiceFieldSchema } from '@app/biller/invoice/domain';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for BillerInvoiceLine, derived from cliter/biller/invoice-line.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const BillerInvoiceLineFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'invoiceId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'invoice',
    type: 'relation',
    cardinality: 'one',
    target: () => BillerInvoiceFieldSchema,
  },
  {
    name: 'concept',
    type: 'varchar',
    nullable: false,
    maxLength: 255,
    rules: { minLength: 1 },
  },
  {
    name: 'deviceId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'device',
    type: 'relation',
    cardinality: 'one',
    target: () => BillerDeviceFieldSchema,
  },
  {
    name: 'deviceCount',
    type: 'int',
    nullable: false,
  },
  {
    name: 'quantity',
    type: 'decimal',
    nullable: false,
    decimals: [12, 2],
  },
  {
    name: 'netAmount',
    type: 'decimal',
    nullable: false,
    decimals: [12, 2],
  },
  {
    name: 'taxRate',
    type: 'decimal',
    nullable: false,
    decimals: [5, 4],
  },
  {
    name: 'grossAmount',
    type: 'decimal',
    nullable: false,
    decimals: [12, 2],
  },
  {
    name: 'sourceRef',
    type: 'varchar',
    nullable: true,
    maxLength: 128,
  },
  {
    name: 'sort',
    type: 'smallint',
    nullable: true,
  },
  {
    name: 'createdAt',
    type: 'dateTime',
    nullable: true,
  },
  {
    name: 'updatedAt',
    type: 'dateTime',
    nullable: true,
  },
  {
    name: 'deletedAt',
    type: 'dateTime',
    nullable: true,
  },
];
