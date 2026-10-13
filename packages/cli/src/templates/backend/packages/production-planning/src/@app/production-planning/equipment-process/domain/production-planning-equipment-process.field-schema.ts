/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-process.aurora.yaml
 */
import { ProductionPlanningEquipmentFieldSchema } from '@app/production-planning/equipment/domain/index.js';
import { ProductionPlanningProcessFieldSchema } from '@app/production-planning/process/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for ProductionPlanningEquipmentProcess, derived from cliter/production-planning/equipment-process.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const ProductionPlanningEquipmentProcessFieldSchema: FieldSchema[] = [
  {
    name: 'equipmentId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'equipment',
    type: 'relation',
    cardinality: 'one',
    target: () => ProductionPlanningEquipmentFieldSchema,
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
];
