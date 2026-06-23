/**
 * @aurora-catalyst-generated
 * @source cliter/partner/partner-replica.aurora.yaml
 */
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for PartnerPartnerReplica, derived from cliter/partner/partner-replica.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const PartnerPartnerReplicaFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'businessPartner',
    type: 'varchar',
    nullable: false,
    maxLength: 10,
    rules: { minLength: 1 },
  },
  {
    name: 'name',
    type: 'varchar',
    nullable: true,
    maxLength: 255,
  },
  {
    name: 'active',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'addressCity',
    type: 'varchar',
    nullable: true,
    maxLength: 128,
  },
  {
    name: 'addressCountry',
    type: 'varchar',
    nullable: true,
    maxLength: 3,
  },
  {
    name: 'syncedAt',
    type: 'dateTime',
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
