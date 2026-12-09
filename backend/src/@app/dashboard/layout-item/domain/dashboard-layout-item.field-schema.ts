/**
 * @aurora-catalyst-generated
 * @source blueprint/dashboard/layout-item.module.yaml
 */
import { DashboardLayoutFieldSchema } from '@app/dashboard/layout/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for DashboardLayoutItem, derived from blueprint/dashboard/layout-item.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const DashboardLayoutItemFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'layoutId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'layout',
    type: 'relation',
    cardinality: 'one',
    target: () => DashboardLayoutFieldSchema,
  },
  {
    name: 'widgetId',
    type: 'varchar',
    nullable: false,
    maxLength: 128,
    rules: { minLength: 1 },
  },
  {
    name: 'x',
    type: 'smallint',
    nullable: false,
  },
  {
    name: 'y',
    type: 'smallint',
    nullable: false,
  },
  {
    name: 'cols',
    type: 'smallint',
    nullable: false,
  },
  {
    name: 'rows',
    type: 'smallint',
    nullable: false,
  },
  {
    name: 'sort',
    type: 'smallint',
    nullable: true,
  },
  {
    name: 'config',
    type: 'jsonb',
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
