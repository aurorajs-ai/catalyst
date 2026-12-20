import type { QueryStatement } from '../../../query-dsl';
import type { DataTableColumnDef } from '../types';
import { getRelationsNode } from './get-relations-node';

describe('getRelationsNode', () => {
  it('returns undefined when no column declares a relation', () => {
    const columns: DataTableColumnDef<Record<string, unknown>>[] = [
      { id: 'rowId' },
      { id: 'name' },
    ];
    expect(getRelationsNode(columns)).toBeUndefined();
  });

  it('does NOT infer relations from dotted ids alone', () => {
    const columns: DataTableColumnDef<Record<string, unknown>>[] = [{ id: 'boundedContext.name' }];
    expect(getRelationsNode(columns)).toBeUndefined();
  });

  it('produces a `{ relation: true }` node from a column with explicit relation', () => {
    const columns: DataTableColumnDef<Record<string, unknown>>[] = [
      { id: 'name' },
      { id: 'boundedContext.name', relation: { association: 'boundedContext' } },
    ];
    expect(getRelationsNode(columns)).toEqual({ boundedContext: true });
  });

  it('deduplicates repeated associations across multiple columns', () => {
    const columns: DataTableColumnDef<Record<string, unknown>>[] = [
      { id: 'boundedContext.name', relation: { association: 'boundedContext' } },
      { id: 'boundedContext.code', relation: { association: 'boundedContext' } },
    ];
    expect(getRelationsNode(columns)).toEqual({ boundedContext: true });
  });

  it('returns one key per distinct association', () => {
    const columns: DataTableColumnDef<Record<string, unknown>>[] = [
      { id: 'name' },
      { id: 'boundedContext.name', relation: { association: 'boundedContext' } },
      { id: 'tenant.code', relation: { association: 'tenant' } },
    ];
    expect(getRelationsNode(columns)).toEqual({ boundedContext: true, tenant: true });
  });

  it('maps a nested chain to a recursive relations node', () => {
    const columns: DataTableColumnDef<Record<string, unknown>>[] = [
      {
        id: 'account.user.name',
        relation: { association: 'account', include: [{ association: 'user' }] },
      },
    ];
    expect(getRelationsNode(columns)).toEqual({
      account: { relations: { user: true } },
    });
  });

  it('merges sibling sub-relations under the same root without duplicating branches', () => {
    const columns: DataTableColumnDef<Record<string, unknown>>[] = [
      {
        id: 'account.user.name',
        relation: { association: 'account', include: [{ association: 'user' }] },
      },
      {
        id: 'account.tenant.code',
        relation: { association: 'account', include: [{ association: 'tenant' }] },
      },
    ];
    expect(getRelationsNode(columns)).toEqual({
      account: { relations: { user: true, tenant: true } },
    });
  });

  it('does not duplicate a sub-relation already present', () => {
    const columns: DataTableColumnDef<Record<string, unknown>>[] = [
      {
        id: 'account.user.name',
        relation: { association: 'account', include: [{ association: 'user' }] },
      },
      {
        id: 'account.user.email',
        relation: { association: 'account', include: [{ association: 'user' }] },
      },
    ];
    expect(getRelationsNode(columns)).toEqual({
      account: { relations: { user: true } },
    });
  });

  it('upgrades a plain `true` node when a later column declares a deeper chain', () => {
    const columns: DataTableColumnDef<Record<string, unknown>>[] = [
      { id: 'account.name', relation: { association: 'account' } },
      {
        id: 'account.user.name',
        relation: { association: 'account', include: [{ association: 'user' }] },
      },
    ];
    expect(getRelationsNode(columns)).toEqual({
      account: { relations: { user: true } },
    });
  });

  it('merges chains of three or more levels', () => {
    const columns: DataTableColumnDef<Record<string, unknown>>[] = [
      {
        id: 'account.user.profile.avatar',
        relation: {
          association: 'account',
          include: [{ association: 'user', include: [{ association: 'profile' }] }],
        },
      },
      {
        id: 'account.user.role.name',
        relation: {
          association: 'account',
          include: [{ association: 'user', include: [{ association: 'role' }] }],
        },
      },
    ];
    expect(getRelationsNode(columns)).toEqual({
      account: {
        relations: {
          user: { relations: { profile: true, role: true } },
        },
      },
    });
  });

  it('does not mutate the source column relation', () => {
    const sourceRelation = {
      association: 'account',
      include: [{ association: 'user' }],
    };
    const columns: DataTableColumnDef<Record<string, unknown>>[] = [
      { id: 'account.user.name', relation: sourceRelation },
      {
        id: 'account.tenant.code',
        relation: { association: 'account', include: [{ association: 'tenant' }] },
      },
    ];

    getRelationsNode(columns);

    expect(sourceRelation).toEqual({
      association: 'account',
      include: [{ association: 'user' }],
    });
  });

  it('emits a node assignable to the DSL statement contract (compile-time anchor)', () => {
    const columns: DataTableColumnDef<Record<string, unknown>>[] = [
      {
        id: 'account.user.name',
        relation: { association: 'account', include: [{ association: 'user' }] },
      },
    ];
    // Fails the type-checked test build if the helper regresses to the
    // Sequelize include array ([{ association, include }]).
    const statement = { relations: getRelationsNode(columns) } satisfies QueryStatement;
    expect(statement.relations).toBeDefined();
  });
});
