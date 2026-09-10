/**
 * A regression guard, and the only one this defect can have.
 *
 * `billerBillingRun` declares `launchedByAccount`, which points at `iam/account`. A relation that
 * crosses a bounded context cannot be expressed in the Drizzle layer — the generator's own
 * relations builder skips it on purpose — so any read that ASKS for it fails outright with
 * "Unknown relation". Measured on the running panel: the runs table rendered "no runs found" over
 * five rows that were in the database.
 *
 * Two places produce that request, and both live in files the generator owns: a column declaring
 * `relation: { association }`, which the data table turns into a relations block, and the shared
 * fragment, which every query on this aggregate spreads. A regeneration restores both, and without
 * this file nothing fails — the symptom is silent and total.
 *
 * The real fix belongs to the generator. See `.backlog/docs/PRD-RELACIONES-CRUZADAS.md` (backlog T-4).
 */
import '@angular/compiler';
import { getRelationsNode } from '@aurora';
import { print } from 'graphql';
import { getBillingRunStandaloneColumns } from './billing-run.columns';
import { billerBillingRunFields } from './data-access/billing-run.graphql';

/** Every relation target that lives outside the `biller` bounded context. */
const FOREIGN_RELATIONS = ['launchedByAccount'];

/**
 * What every column declares, and nothing else. Reading the whole column would drag in the ids, and
 * the harmless foreign-key scalar `launchedByAccountId` contains the relation's own name. Reading
 * only `getRelationsNode`'s output would miss a NESTED `include` chain, which never surfaces at the
 * top level it returns.
 */
function declaredRelations(columns: ReturnType<typeof getBillingRunStandaloneColumns>): string {
  return JSON.stringify(columns.map((column) => column.relation ?? null));
}

describe('the billing-run module asks for no relation that crosses a bounded context', () => {
  it('declares no column that pulls a foreign relation into the pagination', () => {
    const columns = getBillingRunStandaloneColumns();

    for (const relation of FOREIGN_RELATIONS) {
      expect(declaredRelations(columns)).not.toContain(relation);
    }
    expect(getRelationsNode(columns)).toBeUndefined();
  });

  // The positive control, over BOTH detectors the assertion above relies on: a guard whose detector
  // has quietly stopped detecting passes every negative assertion in this file.
  it('still detects a relation when a column declares one, nested or not', () => {
    const columns = getBillingRunStandaloneColumns();
    const probe = { id: 'probe', relation: { association: 'probe' } } as (typeof columns)[number];
    const nested = {
      id: 'nested',
      relation: { association: 'probe', include: [{ association: 'launchedByAccount' }] },
    } as (typeof columns)[number];

    expect(getRelationsNode([...columns, probe])).toEqual({ probe: true });
    expect(declaredRelations([...columns, probe])).toContain('probe');
    // The nested chain the top-level node cannot show is exactly what the string form catches.
    expect(declaredRelations([...columns, nested])).toContain('launchedByAccount');
  });

  it('selects no foreign navigation in the fragment every query on the aggregate shares', () => {
    const fragment = print(billerBillingRunFields);

    for (const relation of FOREIGN_RELATIONS) {
      expect(fragment).not.toContain(`${relation} {`);
    }
  });

  it('keeps the foreign key scalar, which is what the panel actually needs', () => {
    expect(print(billerBillingRunFields)).toContain('launchedByAccountId');
  });
});
