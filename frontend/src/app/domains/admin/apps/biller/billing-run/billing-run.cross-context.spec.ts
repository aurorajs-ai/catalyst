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
 * The real fix belongs to the generator. See `docs/PRD-RELACIONES-CRUZADAS.md` (backlog AU-4).
 */
import '@angular/compiler';
import { getRelationsNode } from '@aurora';
import { print } from 'graphql';
import { getBillingRunStandaloneColumns } from './billing-run.columns';
import { billerBillingRunFields } from './data-access/billing-run.graphql';

/** Every relation target that lives outside the `biller` bounded context. */
const FOREIGN_RELATIONS = ['launchedByAccount'];

describe('the billing-run module asks for no relation that crosses a bounded context', () => {
  it('declares no column that pulls a foreign relation into the pagination', () => {
    const relations = getRelationsNode(getBillingRunStandaloneColumns());

    for (const relation of FOREIGN_RELATIONS) {
      expect(relations?.[relation]).toBeUndefined();
    }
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
