import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { Apollo } from 'apollo-angular';
import { of, throwError } from 'rxjs';
import { deleteMutation, getQuery, insertMutation } from '../../permission-role/data-access';
import { paginationQuery } from '../../permission/data-access';
import {
  NoKnownPermissionsError,
  parsePermissionIds,
  RolePermissionsTransfer,
} from './role-permissions-transfer.service';

const ROLE_ID = '11111111-1111-4111-8111-111111111111';
const P1 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const P2 = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const P3 = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const P4 = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';

describe('parsePermissionIds', () => {
  it('accepts a JSON array of UUIDs and removes duplicates', () => {
    expect(parsePermissionIds(JSON.stringify([P1, P2, P1]))).toEqual([P1, P2]);
  });

  it.each([
    ['not JSON', 'hello'],
    ['a JSON object', JSON.stringify({ ids: [P1] })],
    ['a JSON string', JSON.stringify(P1)],
    ['an empty array', '[]'],
    ['an array with a non-UUID', JSON.stringify([P1, 'not-a-uuid'])],
    ['an array with a non-string', JSON.stringify([P1, 42])],
    ['an empty clipboard', ''],
  ])('rejects %s', (_label, text) => {
    expect(parsePermissionIds(text)).toBeNull();
  });
});

describe('RolePermissionsTransfer.importPermissions', () => {
  // Operation log shared by every mocked request, so the tests can assert ORDER.
  let calls: { op: 'insert' | 'delete'; args: Record<string, unknown> }[];
  let current: string[];
  let existing: string[];
  let insertError: Error | null;
  let readError: Error | null;
  let existenceError: Error | null;

  // Mimics Apollo: a GraphQL error rejects only under errorPolicy 'none'; the app default 'all'
  // resolves with `data: undefined`, which the shared fetchers would turn into an empty result.
  function failed(error: Error, errorPolicy: string | undefined) {
    return errorPolicy === 'none' ? throwError(() => error) : of({ data: undefined, error });
  }

  function setup() {
    const apollo = {
      query: vi.fn(
        ({
          query,
          variables,
          errorPolicy,
        }: {
          query: unknown;
          variables: any;
          errorPolicy?: string;
        }) => {
          if (query === getQuery) {
            if (readError) return failed(readError, errorPolicy);
            return of({ data: { objects: current.map((permissionId) => ({ permissionId })) } });
          }
          if (query === paginationQuery) {
            if (existenceError) return failed(existenceError, errorPolicy);
            const asked: string[] = variables.query.where.id.in;
            const rows = existing.filter((id) => asked.includes(id)).map((id) => ({ id }));
            return of({ data: { pagination: { total: rows.length, count: rows.length, rows } } });
          }
          throw new Error('unexpected query');
        },
      ),
      mutate: vi.fn(({ mutation, variables }: { mutation: unknown; variables: any }) => {
        if (mutation === insertMutation) {
          calls.push({ op: 'insert', args: variables });
          return insertError ? throwError(() => insertError) : of({ data: {} });
        }
        if (mutation === deleteMutation) {
          calls.push({ op: 'delete', args: variables });
          return of({ data: {} });
        }
        throw new Error('unexpected mutation');
      }),
    };
    TestBed.configureTestingModule({ providers: [{ provide: Apollo, useValue: apollo }] });
    return TestBed.inject(RolePermissionsTransfer);
  }

  beforeEach(() => {
    calls = [];
    current = [P1, P2];
    existing = [P2, P3, P4];
    insertError = null;
    readError = null;
    existenceError = null;
  });

  it('inserts the missing pairs first and deletes the surplus ones afterwards', async () => {
    const result = await setup().importPermissions(ROLE_ID, [P2, P3, P4]);

    expect(calls.map((c) => c.op)).toEqual(['insert', 'delete']);
    // only the difference is inserted: P2 is already linked and would violate the pivot key
    expect(calls[0].args['payload']).toEqual([
      { roleId: ROLE_ID, permissionId: P3 },
      { roleId: ROLE_ID, permissionId: P4 },
    ]);
    expect(JSON.stringify(calls[1].args['query'])).toContain(P1);
    expect(JSON.stringify(calls[1].args['query'])).not.toContain(P2);
    expect(result).toEqual({ added: 2, removed: 1, missing: 0 });
  });

  it('never deletes when the insert fails, so the role keeps its permissions', async () => {
    insertError = new Error('boom');

    await expect(setup().importPermissions(ROLE_ID, [P3, P4])).rejects.toThrow('boom');

    expect(calls.map((c) => c.op)).toEqual(['insert']);
  });

  it('skips ids unknown in this environment and reports how many', async () => {
    const unknown = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
    const result = await setup().importPermissions(ROLE_ID, [P3, unknown]);

    expect(calls[0].args['payload']).toEqual([{ roleId: ROLE_ID, permissionId: P3 }]);
    expect(result.missing).toBe(1);
    expect(result.added).toBe(1);
  });

  it('touches nothing when none of the ids exist in this environment', async () => {
    existing = [];

    await expect(setup().importPermissions(ROLE_ID, [P3])).rejects.toBeInstanceOf(
      NoKnownPermissionsError,
    );
    expect(calls).toEqual([]);
  });

  it('rejects without mutating when the current permissions cannot be read', async () => {
    readError = new Error('read failed');

    await expect(setup().importPermissions(ROLE_ID, [P3])).rejects.toThrow('read failed');

    // a failed read must not be mistaken for "the role has no permissions"
    expect(calls).toEqual([]);
  });

  it('rejects with the GraphQL error, not NoKnownPermissionsError, when the existence check fails', async () => {
    existenceError = new Error('paginate failed');

    const outcome = setup().importPermissions(ROLE_ID, [P3]);

    await expect(outcome).rejects.toThrow('paginate failed');
    await expect(outcome).rejects.not.toBeInstanceOf(NoKnownPermissionsError);
    expect(calls).toEqual([]);
  });

  it('sends no request when the role already has exactly those permissions', async () => {
    existing = [P1, P2];

    const result = await setup().importPermissions(ROLE_ID, [P1, P2]);

    expect(calls).toEqual([]);
    expect(result).toEqual({ added: 0, removed: 0, missing: 0 });
  });
});

describe('RolePermissionsTransfer.readPermissionIds', () => {
  it('rejects instead of returning an empty list when the read fails', async () => {
    const query = vi.fn(({ errorPolicy }: { errorPolicy?: string }) =>
      errorPolicy === 'none'
        ? throwError(() => new Error('read failed'))
        : of({ data: undefined, error: new Error('read failed') }),
    );
    TestBed.configureTestingModule({ providers: [{ provide: Apollo, useValue: { query } }] });

    await expect(
      TestBed.inject(RolePermissionsTransfer).readPermissionIds(ROLE_ID),
    ).rejects.toThrow('read failed');
  });

  it('returns the permission ids linked to the role', async () => {
    const query = vi.fn(() =>
      of({ data: { objects: [{ permissionId: P1 }, { permissionId: P2 }] } }),
    );
    TestBed.configureTestingModule({ providers: [{ provide: Apollo, useValue: { query } }] });

    await expect(
      TestBed.inject(RolePermissionsTransfer).readPermissionIds(ROLE_ID),
    ).resolves.toEqual([P1, P2]);
    expect(JSON.stringify((query.mock.calls[0] as any)[0].variables.query)).toContain(ROLE_ID);
  });
});
