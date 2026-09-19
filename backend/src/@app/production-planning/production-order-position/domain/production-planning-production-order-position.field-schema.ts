/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.aurora.yaml
 */
import { IamAccountFieldSchema } from '@app/iam/account/domain/index.js';
import { ProductionPlanningProductionOrderHeaderFieldSchema } from '@app/production-planning/production-order-header/domain/index.js';
import { ProductionPlanningProductionOrderPositionEventFieldSchema } from '@app/production-planning/production-order-position-event/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for ProductionPlanningProductionOrderPosition, derived from cliter/production-planning/production-order-position.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const ProductionPlanningProductionOrderPositionFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'productionOrderHeaderId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'productionOrderHeader',
    type: 'relation',
    cardinality: 'one',
    target: () => ProductionPlanningProductionOrderHeaderFieldSchema,
  },
  {
    name: 'status',
    type: 'enum',
    nullable: false,
    enumOptions: ['PENDING', 'IN_PROGRESS', 'ON_HOLD', 'DONE'],
    readOnly: true,
  },
  {
    name: 'code',
    type: 'varchar',
    nullable: true,
    maxLength: 36,
    readOnly: true,
  },
  {
    name: 'batch',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
  },
  {
    name: 'roomIds',
    type: 'array',
    nullable: true,
  },
  {
    name: 'equipments',
    type: 'jsonb',
    nullable: true,
  },
  {
    name: 'startDate',
    type: 'dateTime',
    nullable: true,
  },
  {
    name: 'endDate',
    type: 'dateTime',
    nullable: true,
  },
  {
    name: 'totalEstimatedWeight',
    type: 'int',
    nullable: true,
  },
  {
    name: 'totalWeight',
    type: 'int',
    nullable: true,
    readOnly: true,
  },
  {
    name: 'totalProcessedWeight',
    type: 'int',
    nullable: true,
    readOnly: true,
  },
  {
    name: 'totalDuration',
    type: 'int',
    nullable: true,
    readOnly: true,
  },
  {
    name: 'accounts',
    type: 'relation',
    cardinality: 'many',
    target: () => IamAccountFieldSchema,
  },
  {
    name: 'events',
    type: 'relation',
    cardinality: 'many',
    target: () => ProductionPlanningProductionOrderPositionEventFieldSchema,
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
