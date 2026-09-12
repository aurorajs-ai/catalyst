/**
 * A regression guard, and the only one this defect can have.
 *
 * `hubApp.application` is a cross-BC relation into `o-auth/application`, and `hubSanitizeEagerLoads()`
 * strips `relations` from BOTH `queryStatement` and `constraint` on every hub/app read path
 * (BR-HUB-APP-003, blocking) so a client can never eager-load `OAuthApplication.secret` through the
 * launchpad. That makes the relation permanently unresolvable here, by design — not a wiring bug — so
 * unlike the other cross-BC columns cleared in T-4.3, this one is REMOVED rather than kept with a
 * missing-relation marker. `HubApp.code` already IS the OAuth client_id (BR-HUB-APP-013), so the
 * column added nothing `code` does not already show. A regeneration restores both the column and the
 * fragment's navigation selection; without this file nothing fails.
 */
import { getRelationsNode } from '@aurora';
import { print } from 'graphql';
import { getAppStandaloneColumns } from './app.columns';
import { hubAppFields } from './data-access/app.graphql';

/** Every relation target that must never be requested from a hub/app read (BR-HUB-APP-003). */
const FOREIGN_RELATIONS = ['application'];

function declaredRelations(columns: ReturnType<typeof getAppStandaloneColumns>): string {
  return JSON.stringify(columns.map((column) => column.relation ?? null));
}

describe('the hub/app module asks for no relation hubSanitizeEagerLoads can never resolve', () => {
  it('declares no column that pulls the application relation into the pagination', () => {
    const columns = getAppStandaloneColumns();

    for (const relation of FOREIGN_RELATIONS) {
      expect(declaredRelations(columns)).not.toContain(relation);
    }
    expect(getRelationsNode(columns)).toBeUndefined();
  });

  // Positive control: a guard whose detector has quietly stopped detecting passes every
  // negative assertion in this file.
  it('still detects a relation when a column declares one', () => {
    const columns = getAppStandaloneColumns();
    const probe = { id: 'probe', relation: { association: 'probe' } } as (typeof columns)[number];

    expect(getRelationsNode([...columns, probe])).toEqual({ probe: true });
    expect(declaredRelations([...columns, probe])).toContain('probe');
  });

  it('selects no application navigation in the fragment every query on the aggregate shares', () => {
    const fragment = print(hubAppFields);

    for (const relation of FOREIGN_RELATIONS) {
      expect(fragment).not.toContain(`${relation} {`);
    }
  });

  it('keeps the foreign key scalar, which is what code already surfaces as the client_id', () => {
    expect(print(hubAppFields)).toContain('applicationId');
  });
});
