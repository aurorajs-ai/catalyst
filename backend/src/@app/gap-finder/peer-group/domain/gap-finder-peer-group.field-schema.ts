/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/peer-group.aurora.yaml
 */
import { GapFinderCompanyFieldSchema } from '@app/gap-finder/company';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for GapFinderPeerGroup, derived from cliter/gap-finder/peer-group.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const GapFinderPeerGroupFieldSchema: FieldSchema[] = [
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
    name: 'peerCompanyId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'peerCompany',
    type: 'relation',
    cardinality: 'one',
    target: () => GapFinderCompanyFieldSchema,
  },
  {
    name: 'source',
    type: 'enum',
    nullable: false,
    enumOptions: ['FMP_STOCK_PEERS', 'MANUAL', 'AI_RESEARCH'],
  },
  {
    name: 'isActive',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'curationReason',
    type: 'varchar',
    nullable: true,
    maxLength: 500,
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
