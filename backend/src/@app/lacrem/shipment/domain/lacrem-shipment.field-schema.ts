/**
 * @aurora-catalyst-generated
 * @source blueprint/lacrem/shipment.module.yaml
 */
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for LacremShipment, derived from blueprint/lacrem/shipment.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const LacremShipmentFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'executedAt',
    type: 'dateTime',
    nullable: false,
  },
  {
    name: 'status',
    type: 'enum',
    nullable: false,
    enumOptions: ['SUCCESS', 'FAIL'],
  },
  {
    name: 'attemptNumber',
    type: 'int',
    nullable: false,
  },
  {
    name: 'payload',
    type: 'json',
    nullable: true,
  },
  {
    name: 'response',
    type: 'text',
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
