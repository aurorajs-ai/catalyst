// SYNTHESIZED — no prior precedent for testing a Drizzle schema's index declarations in this
// codebase; introspects the table via drizzle-orm's `getTableConfig`, the same helper the
// Drizzle engine uses internally to read a pgTable's index metadata.
import { StringChunk } from 'drizzle-orm';
import { getTableConfig } from 'drizzle-orm/pg-core';

import { dashboardLayoutTable } from '@app/dashboard/layout/infrastructure/drizzle/dashboard-drizzle-layout.schema.js';

describe('dashboardLayoutTable — indexes', () => {
  it('declares dashboard_layout_row_id as a simple unique index', () => {
    const { indexes } = getTableConfig(dashboardLayoutTable);

    const rowIdIndex = indexes.find((index) => index.config.name === 'dashboard_layout_row_id');

    expect(rowIdIndex).toBeDefined();
    expect(rowIdIndex?.config.unique).toBe(true);
  });

  it('declares the MANUALLY MAINTAINED partial unique index guarding the personal-layout TOCTOU (BR-DASHBOARD-LAYOUT-001)', () => {
    const { indexes } = getTableConfig(dashboardLayoutTable);

    const accountUniqueIndex = indexes.find(
      (index) => index.config.name === 'dashboard_layout_account_id_unique',
    );

    expect(accountUniqueIndex).toBeDefined();
    expect(accountUniqueIndex?.config.unique).toBe(true);
    const columnNames = accountUniqueIndex?.config.columns.map((column) =>
      'name' in column ? column.name : undefined,
    );
    expect(columnNames).toEqual(['account_id']);

    // Partial index: WHERE role_id IS NULL — at-most-one personal layout per account.
    const whereClause = accountUniqueIndex?.config.where;
    expect(whereClause).toBeDefined();
    const whereSql = whereClause?.queryChunks
      .map((chunk) => (chunk instanceof StringChunk ? chunk.value : ''))
      .join('');
    expect(whereSql).toContain('role_id IS NULL');
  });
});
