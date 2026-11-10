/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/account-production-order-position.module.yaml
 */
import { IamAccountFieldSchema } from '@app/iam/account/domain/index.js';
import { ProductionPlanningProductionOrderPositionFieldSchema } from '@app/production-planning/production-order-position/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for ProductionPlanningAccountProductionOrderPosition, derived from cliter/production-planning/account-production-order-position.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const ProductionPlanningAccountProductionOrderPositionFieldSchema: FieldSchema[] = [
  {
    name: 'accountId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'account',
    type: 'relation',
    cardinality: 'one',
    target: () => IamAccountFieldSchema,
  },
  {
    name: 'productionOrderPositionId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'productionOrderPosition',
    type: 'relation',
    cardinality: 'one',
    target: () => ProductionPlanningProductionOrderPositionFieldSchema,
  },
];
