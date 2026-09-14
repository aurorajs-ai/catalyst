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
import { Kind, print, type FieldNode, type FragmentDefinitionNode } from 'graphql';
import { getBillingRunStandaloneColumns } from './billing-run.columns';
import { billerBillingRunFields } from './data-access/billing-run.graphql';

/**
 * Reads the exact set of sub-field names selected under `launchedByAccount` in the shared
 * fragment, by walking the AST rather than substring-matching the printed document — a
 * blacklist of forbidden field names (dPermissions, dTenants, ...) passes even after someone
 * adds a NEW field the list never anticipated; an exact selection-set assertion cannot.
 */
function launchedByAccountSelection(): string[] {
  const fragment = billerBillingRunFields.definitions[0] as FragmentDefinitionNode;
  const field = fragment.selectionSet.selections.find(
    (s): s is FieldNode => s.kind === Kind.FIELD && s.name.value === 'launchedByAccount',
  );
  if (!field?.selectionSet) return [];
  return field.selectionSet.selections
    .filter((s): s is FieldNode => s.kind === Kind.FIELD)
    .map((s) => s.name.value);
}

describe('the billing-run module asks for the launchedByAccount relation it now resolves', () => {
  it('declares a column that requests the launchedByAccount relation', () => {
    const columns = getBillingRunStandaloneColumns();
    const column = columns.find((c) => c.id === 'launchedByAccount.email');

    expect(column?.relation).toEqual({ association: 'launchedByAccount' });
    // The list also renders the run's cycle code, so its relation is requested too. The point of
    // this assertion is that the set stays EXHAUSTIVE: a relation nobody renders must not appear.
    expect(getRelationsNode(columns)).toEqual({ launchedByAccount: true, billingCycle: true });
  });

  it('selects EXACTLY id, email, username under launchedByAccount — never the permission snapshot', () => {
    expect(launchedByAccountSelection().sort()).toEqual(['email', 'id', 'username']);
  });

  it('keeps the foreign key scalar', () => {
    expect(print(billerBillingRunFields)).toContain('launchedByAccountId');
  });
});
