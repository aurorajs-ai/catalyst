import type { ColumnDef } from '@tanstack/angular-table';
import type { ValueOf } from '../../types';

export const DEFAULT_PAGE_SIZE = 10;

export interface ColumnConfig {
  readonly type?: ColumnDataType;
  readonly field: string;
  readonly sort?: string;
  readonly translation?: string;
  readonly label?: string;
  readonly sortable?: boolean;
  readonly isUnaccent?: boolean;
}

export const ColumnDataType = {
  ACTIONS: 'ACTIONS',
  ARRAY: 'ARRAY',
  BOOLEAN: 'BOOLEAN',
  CHECKBOX: 'CHECKBOX',
  DATE: 'DATE',
  DRAG_AND_DROP: 'DRAG_AND_DROP',
  ENUM: 'ENUM',
  JSONB: 'JSONB',
  NUMBER: 'NUMBER',
  STRING: 'STRING',
  TIMESTAMP: 'TIMESTAMP',
  TRANSLATIONS_MENU: 'TRANSLATIONS_MENU',
  UUID: 'UUID',
} as const;

export type ColumnDataType = ValueOf<typeof ColumnDataType>;

export type GridColumnDef<T> = ColumnDef<T> & {
  readonly label?: string | (() => string);
  readonly sortable?: boolean;
  readonly filterable?: boolean;
  readonly exportable?: boolean;
  readonly searchable?: boolean;
};

export interface GridData<T = any> {
  // The total number of records filtered.
  count: number;

  // The total number of records that are available.
  total: number;

  // The data that will be rendered by the Grid as an array.
  rows: T[];
}

export interface LabeledColumn {
  key: string;
  label: string;
}
