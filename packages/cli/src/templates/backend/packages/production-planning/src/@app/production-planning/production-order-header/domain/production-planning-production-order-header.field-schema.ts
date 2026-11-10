/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.module.yaml
 */
import { ProductionPlanningProductFieldSchema } from '@app/production-planning/product/domain/index.js';
import { ProductionPlanningProductionCenterFieldSchema } from '@app/production-planning/production-center/domain/index.js';
import { ProductionPlanningProductionOrderPositionFieldSchema } from '@app/production-planning/production-order-position/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for ProductionPlanningProductionOrderHeader, derived from cliter/production-planning/production-order-header.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const ProductionPlanningProductionOrderHeaderFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'productionCenterId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'productionCenter',
    type: 'relation',
    cardinality: 'one',
    target: () => ProductionPlanningProductionCenterFieldSchema,
  },
  {
    name: 'code',
    type: 'varchar',
    nullable: true,
    maxLength: 36,
    readOnly: true,
  },
  {
    name: 'status',
    type: 'enum',
    nullable: false,
    enumOptions: ['PENDING', 'PROVISIONED', 'CANCELLED', 'IN_PROGRESS', 'ON_HOLD', 'DONE'],
    readOnly: true,
  },
  {
    name: 'productId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'product',
    type: 'relation',
    cardinality: 'one',
    target: () => ProductionPlanningProductFieldSchema,
  },
  {
    name: 'estimatedStartDate',
    type: 'date',
    nullable: true,
  },
  {
    name: 'estimatedEndDate',
    type: 'date',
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
    name: 'positions',
    type: 'relation',
    cardinality: 'many',
    target: () => ProductionPlanningProductionOrderPositionFieldSchema,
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
