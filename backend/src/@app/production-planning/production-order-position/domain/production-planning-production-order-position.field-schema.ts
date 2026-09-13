/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.aurora.yaml
 */
import { IamAccountFieldSchema } from '@app/iam/account/domain';
import { ProductionPlanningProductionOrderHeaderFieldSchema } from '@app/production-planning/production-order-header/domain';
import { ProductionPlanningProductionOrderPositionEventFieldSchema } from '@app/production-planning/production-order-position-event/domain';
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
    readonly: true,
  },
  {
    name: 'code',
    type: 'varchar',
    nullable: true,
    maxLength: 36,
    readonly: true,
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
    type: 'date',
    nullable: true,
  },
  {
    name: 'endDate',
    type: 'date',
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
    readonly: true,
  },
  {
    name: 'totalProcessedWeight',
    type: 'int',
    nullable: true,
    readonly: true,
  },
  {
    name: 'totalDuration',
    type: 'int',
    nullable: true,
    readonly: true,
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
