/**
 * Contract tests for `usePivotMembership`'s query shapes in the Aurora Query
 * DSL (F4 port).
 *
 * Anti-theater strategy: assertions deep-equal the EXACT canonical DSL where
 * shapes captured at the Apollo boundary (bare `or`, `{ eq: ... }` leaves).
 * A regression to `[Operator.or]` or to bare-scalar equality (`{ roleId: id }`
 * — rejected by the F3 server-side whitelist validator) fails these tests.
 */
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { gql } from '@apollo/client/core';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import { usePivotMembership } from './use-pivot-membership';

const GET_QUERY = gql`
  query IamGetPermissionsRoles($query: JSON) {
    iamGetPermissionsRoles(query: $query) {
      roleId
      permissionId
    }
  }
`;
const INSERT_MUTATION = gql`
  mutation IamInsertPermissionsRoles($payload: [JSON]!) {
    iamInsertPermissionsRoles(payload: $payload)
  }
`;
const DELETE_MUTATION = gql`
  mutation IamDeletePermissionsRoles($query: JSON) {
    iamDeletePermissionsRoles(query: $query)
  }
`;

interface CapturedOperation {
  variables?: Record<string, unknown>;
}

function makeApolloMock(rows: Record<string, unknown>[]) {
  const queries: CapturedOperation[] = [];
  const mutations: CapturedOperation[] = [];
  const apolloMock = {
    query: (options: CapturedOperation) => {
      queries.push(options);
      return of({ data: { iamGetPermissionsRoles: rows } });
    },
    mutate: (options: CapturedOperation) => {
      mutations.push(options);
      return of({ data: {} });
    },
  };
  return { apolloMock, queries, mutations };
}

function setup(rows: Record<string, unknown>[] = []) {
  const { apolloMock, queries, mutations } = makeApolloMock(rows);
  TestBed.configureTestingModule({ providers: [{ provide: Apollo, useValue: apolloMock }] });
  const membership = TestBed.runInInjectionContext(() =>
    usePivotMembership({
      pivotConfig: {
        getQuery: GET_QUERY,
        getKey: 'iamGetPermissionsRoles',
        insertMutation: INSERT_MUTATION,
        deleteMutation: DELETE_MUTATION,
      },
      parentField: 'roleId',
      childField: 'permissionId',
      parentId: () => 'r1',
    }),
  );
  return { membership, queries, mutations };
}

describe('usePivotMembership — DSL query shapes', () => {
  it('refresh() reads the pivot rows with an eq leaf on the parent field', async () => {
    const { membership, queries } = setup([{ roleId: 'r1', permissionId: 'p1' }]);

    await membership.refresh();

    expect(queries).toHaveLength(1);
    expect(queries[0].variables).toEqual({
      query: { where: { roleId: { eq: 'r1' } } },
    });
    expect(Array.from(membership.linkedIds())).toEqual(['p1']);
  });

  it('unlink() of multiple ids composes the composite keys with a bare or', async () => {
    const { membership, mutations } = setup();

    await membership.unlink(['p1', 'p2']);

    expect(mutations).toHaveLength(1);
    expect(mutations[0].variables).toEqual({
      query: {
        where: {
          or: [
            { roleId: { eq: 'r1' }, permissionId: { eq: 'p1' } },
            { roleId: { eq: 'r1' }, permissionId: { eq: 'p2' } },
          ],
        },
      },
      constraint: undefined,
    });
  });

  it('unlink() of a single id emits the flat composite equality without or', async () => {
    const { membership, mutations } = setup();

    await membership.unlink(['p1']);

    expect(mutations).toHaveLength(1);
    expect(mutations[0].variables).toEqual({
      query: {
        where: { roleId: { eq: 'r1' }, permissionId: { eq: 'p1' } },
      },
      constraint: undefined,
    });
  });

  it('link() silently drops child ids already linked (dedup preserved)', async () => {
    const { membership, mutations } = setup([{ roleId: 'r1', permissionId: 'p1' }]);

    await membership.refresh();
    await membership.link(['p1', 'p2']);

    // Only the insert mutation for the NOT-yet-linked id fires.
    expect(mutations).toHaveLength(1);
    expect(mutations[0].variables).toEqual({
      payload: [{ roleId: 'r1', permissionId: 'p2' }],
    });
  });

  it('link() with only already-linked ids is a no-op', async () => {
    const { membership, mutations } = setup([{ roleId: 'r1', permissionId: 'p1' }]);

    await membership.refresh();
    await membership.link(['p1']);

    expect(mutations).toHaveLength(0);
  });
});
