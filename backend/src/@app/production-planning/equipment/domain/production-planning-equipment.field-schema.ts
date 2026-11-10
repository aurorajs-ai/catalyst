/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment.module.yaml
 */
import { ProductionPlanningEquipmentFormatFieldSchema } from '@app/production-planning/equipment-format/domain/index.js';
import { ProductionPlanningProcessFieldSchema } from '@app/production-planning/process/domain/index.js';
import { ProductionPlanningProductionCenterFieldSchema } from '@app/production-planning/production-center/domain/index.js';
import { ProductionPlanningRoomFieldSchema } from '@app/production-planning/room/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for ProductionPlanningEquipment, derived from cliter/production-planning/equipment.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const ProductionPlanningEquipmentFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'name',
    type: 'varchar',
    nullable: false,
    maxLength: 255,
    rules: { minLength: 1 },
  },
  {
    name: 'type',
    type: 'enum',
    nullable: false,
    enumOptions: ['MOBILE', 'STATIONARY'],
  },
  {
    name: 'processes',
    type: 'relation',
    cardinality: 'many',
    target: () => ProductionPlanningProcessFieldSchema,
  },
  {
    name: 'processIds',
    type: 'array',
    nullable: false,
    rules: { minLength: 1, translationKey: 'production-planning.error.equipmentProcessesRequired' },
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
    name: 'equipmentFormats',
    type: 'relation',
    cardinality: 'many',
    target: () => ProductionPlanningEquipmentFormatFieldSchema,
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
