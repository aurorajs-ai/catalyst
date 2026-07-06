/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/special-situation.aurora.yaml
 */
import { GapFinderCompanyFieldSchema } from '@app/gap-finder/company';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for GapFinderSpecialSituation, derived from cliter/gap-finder/special-situation.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const GapFinderSpecialSituationFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'companyId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'company',
    type: 'relation',
    cardinality: 'one',
    target: () => GapFinderCompanyFieldSchema,
  },
  {
    name: 'type',
    type: 'enum',
    nullable: false,
    enumOptions: ['SPINOFF', 'DIVESTITURE', 'RESTRUCTURING', 'ACTIVIST_13D'],
  },
  {
    name: 'detectedDate',
    type: 'date',
    nullable: false,
  },
  {
    name: 'eventDate',
    type: 'date',
    nullable: true,
  },
  {
    name: 'sourceUrl',
    type: 'varchar',
    nullable: true,
    maxLength: 2046,
  },
  {
    name: 'summary',
    type: 'text',
    nullable: true,
  },
  {
    name: 'status',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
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
