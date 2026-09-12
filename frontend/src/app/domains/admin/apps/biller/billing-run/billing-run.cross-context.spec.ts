/**
 * T-4.3: since T-4.2, `billerBillingRun.launchedByAccount` is served by the backend (measured —
 * `crossBcRelations` in `backend/src/@config/drizzle/aurora-drizzle-schema.ts:134-235`). The
 * `FOREIGN_RELATIONS` guard this file used to carry (asserting the column's ABSENCE) is now false:
 * `5ab63b3f9` removed the column and the fragment's navigation selection as a stop-gap for a
 * backend limitation that no longer applies. This replaces that guard with its positive
 * counterpart — the column is declared, requests the `launchedByAccount` relation, and the shared
 * fragment selects it (minimally: `id email username`, never the permission snapshot fields a
 * billing list has no business reading).
 */
import { getRelationsNode } from '@aurora';
import { print } from 'graphql';
import { getBillingRunStandaloneColumns } from './billing-run.columns';
import { billerBillingRunFields } from './data-access/billing-run.graphql';

describe('the billing-run module asks for the launchedByAccount relation it now resolves', () => {
  it('declares a column that requests the launchedByAccount relation', () => {
    const columns = getBillingRunStandaloneColumns();
    const column = columns.find((c) => c.id === 'launchedByAccount.email');

    expect(column?.relation).toEqual({ association: 'launchedByAccount' });
    expect(getRelationsNode(columns)).toEqual({ launchedByAccount: true });
  });

  it('selects launchedByAccount in the fragment every query on the aggregate shares', () => {
    const fragment = print(billerBillingRunFields);

    expect(fragment).toContain('launchedByAccount {');
    expect(fragment).toContain('id');
    expect(fragment).toContain('email');
    expect(fragment).toContain('username');
  });

  it('does NOT select the launcher permission snapshot — a billing list has no need for it', () => {
    const fragment = print(billerBillingRunFields);

    for (const field of [
      'dPermissions',
      'dTenants',
      'dApplicationCodes',
      'meta',
      'tags',
      'scopes',
    ]) {
      expect(fragment).not.toContain(field);
    }
  });

  it('keeps the foreign key scalar', () => {
    expect(print(billerBillingRunFields)).toContain('launchedByAccountId');
  });
});
