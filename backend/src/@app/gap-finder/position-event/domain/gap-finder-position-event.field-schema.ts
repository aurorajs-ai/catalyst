/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position-event.aurora.yaml
 */
import { GapFinderPositionFieldSchema } from '@app/gap-finder/position';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for GapFinderPositionEvent, derived from cliter/gap-finder/position-event.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const GapFinderPositionEventFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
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
    target: () => GapFinderPositionFieldSchema,
  },
  {
    name: 'kind',
    type: 'enum',
    nullable: false,
    enumOptions: ['ENTRY', 'ADD', 'TRIM', 'EXIT'],
  },
  {
    name: 'eventDate',
    type: 'date',
    nullable: false,
  },
  {
    name: 'price',
    type: 'decimal',
    nullable: false,
    decimals: [12, 4],
  },
  {
    name: 'quantity',
    type: 'decimal',
    nullable: false,
    decimals: [18, 4],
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
