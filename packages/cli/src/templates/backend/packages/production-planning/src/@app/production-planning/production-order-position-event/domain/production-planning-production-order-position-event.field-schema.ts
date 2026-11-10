/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position-event.module.yaml
 */
import { IamAccountFieldSchema } from '@app/iam/account/domain/index.js';
import { ProductionPlanningEquipmentFieldSchema } from '@app/production-planning/equipment/domain/index.js';
import { ProductionPlanningIssueTypeFieldSchema } from '@app/production-planning/issue-type/domain/index.js';
import { ProductionPlanningProcessFieldSchema } from '@app/production-planning/process/domain/index.js';
import { ProductionPlanningProductionOrderPositionFieldSchema } from '@app/production-planning/production-order-position/domain/index.js';
import { ProductionPlanningRoomFieldSchema } from '@app/production-planning/room/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for ProductionPlanningProductionOrderPositionEvent, derived from cliter/production-planning/production-order-position-event.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const ProductionPlanningProductionOrderPositionEventFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'productionOrderPositionId',
    type: 'id',
    nullable: false,
    maxLength: 36,
    createOnly: true,
  },
  {
    name: 'productionOrderPosition',
    type: 'relation',
    cardinality: 'one',
    target: () => ProductionPlanningProductionOrderPositionFieldSchema,
  },
  {
    name: 'accountId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'account',
    type: 'relation',
    cardinality: 'one',
    target: () => IamAccountFieldSchema,
  },
  {
    name: 'status',
    type: 'enum',
    nullable: false,
    enumOptions: ['IN_PROGRESS', 'DONE'],
    readOnly: true,
  },
  {
    name: 'processId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'process',
    type: 'relation',
    cardinality: 'one',
    target: () => ProductionPlanningProcessFieldSchema,
  },
  {
    name: 'roomId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'room',
    type: 'relation',
    cardinality: 'one',
    target: () => ProductionPlanningRoomFieldSchema,
  },
  {
    name: 'equipmentId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'equipment',
    type: 'relation',
    cardinality: 'one',
    target: () => ProductionPlanningEquipmentFieldSchema,
  },
  {
    name: 'startAt',
    type: 'dateTime',
    nullable: true,
  },
  {
    name: 'endAt',
    type: 'dateTime',
    nullable: true,
  },
  {
    name: 'typeStop',
    type: 'enum',
    nullable: false,
    enumOptions: ['WORK_STOP', 'ISSUE', 'PROCESS_COMPLETED', 'OTHER'],
  },
  {
    name: 'issueTypeId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'issueType',
    type: 'relation',
    cardinality: 'one',
    target: () => ProductionPlanningIssueTypeFieldSchema,
  },
  {
    name: 'totalDuration',
    type: 'int',
    nullable: true,
    readOnly: true,
  },
  {
    name: 'totalWeight',
    type: 'int',
    nullable: true,
  },
  {
    name: 'observations',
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
