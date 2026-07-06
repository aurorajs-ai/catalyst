/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-price.aurora.yaml
 */
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for GapFinderAiPrice, derived from cliter/gap-finder/ai-price.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const GapFinderAiPriceFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'provider',
    type: 'varchar',
    nullable: false,
    maxLength: 64,
    rules: { minLength: 1 },
  },
  {
    name: 'model',
    type: 'varchar',
    nullable: false,
    maxLength: 128,
    rules: { minLength: 1 },
  },
  {
    name: 'inputPerMtok',
    type: 'decimal',
    nullable: true,
    decimals: [12, 4],
  },
  {
    name: 'outputPerMtok',
    type: 'decimal',
    nullable: true,
    decimals: [12, 4],
  },
  {
    name: 'cachedPerMtok',
    type: 'decimal',
    nullable: true,
    decimals: [12, 4],
  },
  {
    name: 'validFrom',
    type: 'date',
    nullable: false,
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
