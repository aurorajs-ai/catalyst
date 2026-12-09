import { DataTableViewsStore, NoDataTableViewsStore } from '@aurora/components';
/**
 * T-2: `queryFindById` legitimately returns `null` both for "record does not exist" and for a
 * read that failed silently before this fix (see `graphql.spec.ts` — the fix lives at the toast
 * layer, not here). Either way, `accountDetailResolver` must not let `AccountDetailComponent`
 * ever instantiate with a missing item — that is what rendered an empty "new account" form under
 * an "Edit" heading. Returning a `RedirectCommand` from the resolver stops the navigation before
 * the component is created (verified against the router internals: `resolveNode` in
 * `@angular/router` throws a redirecting navigation error for ANY named resolver value that is
 * `instanceof RedirectCommand`, even inside a `resolve: { item: ... }` map).
 */
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import type { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { RedirectCommand, Router, UrlTree } from '@angular/router';
import { DEFAULT_PAGE_SIZE, encodeFilterTree, LangService } from '@aurora';
import { Apollo } from 'apollo-angular';
import { firstValueFrom, isObservable, of, type Observable } from 'rxjs';
import { TENANT_LIST_CONFIG } from '../../tenant';
import {
  accountDetailResolver,
  accountListResolver,
  accountNewResolver,
} from './account.resolvers';

function routeWithId(id: string | null): ActivatedRouteSnapshot {
  return { paramMap: { get: () => id } } as unknown as ActivatedRouteSnapshot;
}

describe('accountDetailResolver', () => {
  const query = vi.fn();
  const createUrlTree = vi.fn();

  beforeEach(() => {
    query.mockReset();
    // Every optionList$ / queryFindById call shares this mock; an empty `data` object makes
    // queryPaginate fall back to `{ rows: [] }` and queryFindById fall back to `null` for every
    // key, which is exactly the "no item" case under test.
    query.mockReturnValue(of({ data: {} }));
    createUrlTree.mockReset();
    createUrlTree.mockReturnValue({} as UrlTree);

    TestBed.configureTestingModule({
      providers: [
        { provide: Apollo, useValue: { query } },
        { provide: DataTableViewsStore, useClass: NoDataTableViewsStore },
        { provide: Router, useValue: { createUrlTree } },
        { provide: LangService, useValue: { load: () => Promise.resolve(), panel: () => [] } },
      ],
    });
  });

  async function runResolver(id: string | null) {
    const result = TestBed.runInInjectionContext(() =>
      accountDetailResolver(routeWithId(id), {} as RouterStateSnapshot),
    );
    return isObservable(result) ? await firstValueFrom(result) : result;
  }

  it('redirects to the account list instead of resolving when the item comes back null', async () => {
    const result = await runResolver('missing-id');

    expect(result).toBeInstanceOf(RedirectCommand);
    expect(createUrlTree).toHaveBeenCalledWith(['/iam/account']);
  });

  it('resolves the account data normally when the item is found', async () => {
    query.mockImplementation((options: { variables?: { id?: string } }) =>
      options.variables?.id
        ? of({ data: { object: { id: '1', username: 'jdoe' } } })
        : of({ data: {} }),
    );

    const result = await runResolver('1');

    expect(result).not.toBeInstanceOf(RedirectCommand);
    expect(result).toMatchObject({ item: { id: '1', username: 'jdoe' } });
  });

  // T-307: tenants are searched on the server by the async selector, so the resolver only
  // seeds the first page instead of loading every tenant (limit 1000).
  describe('tenant options seed', () => {
    const tenantLimits = () =>
      query.mock.calls
        .map(
          ([options]) => options as { query: unknown; variables?: { query?: { limit?: number } } },
        )
        .filter((options) => options.query === TENANT_LIST_CONFIG.queryPagination)
        .map((options) => options.variables?.query?.limit);

    it('detail resolver requests only the first page of tenants', async () => {
      await runResolver('1');

      expect(tenantLimits()).toEqual([DEFAULT_PAGE_SIZE]);
    });

    it('new resolver requests only the first page of tenants', async () => {
      const result = TestBed.runInInjectionContext(() =>
        accountNewResolver({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
      );
      if (isObservable(result)) await firstValueFrom(result);

      expect(tenantLimits()).toEqual([DEFAULT_PAGE_SIZE]);
    });

    it('list resolver does not request tenants', async () => {
      const result = TestBed.runInInjectionContext(() =>
        accountListResolver(listRoute(), {} as RouterStateSnapshot),
      );
      if (isObservable(result)) await firstValueFrom(result);

      expect(query).toHaveBeenCalled();
      expect(tenantLimits()).toEqual([]);
    });
  });
});

function listRoute(params: Record<string, string> = {}): ActivatedRouteSnapshot {
  return {
    queryParamMap: { get: (key: string) => params[key] ?? null },
  } as unknown as ActivatedRouteSnapshot;
}

describe('accountListResolver working state', () => {
  const query = vi.fn();

  beforeEach(() => {
    query.mockReset();
    query.mockReturnValue(of({ data: {} }));
    TestBed.configureTestingModule({
      providers: [
        { provide: Apollo, useValue: { query } },
        { provide: DataTableViewsStore, useClass: NoDataTableViewsStore },
      ],
    });
  });

  async function runList(params: Record<string, string>) {
    const result = TestBed.runInInjectionContext(() =>
      accountListResolver(listRoute(params), {} as RouterStateSnapshot),
    );
    return (await firstValueFrom(result as Observable<unknown>)) as {
      workingState: { state: { page: number; size: number } };
    };
  }

  it('builds the query from ?page=2&size=20&sort=-email and returns the resolved state', async () => {
    const resolved = await runList({ page: '2', size: '20', sort: '-email' });

    const variables = query.mock.calls[0][0].variables as {
      query: { offset: number; limit: number; order: unknown[]; relations?: unknown };
    };
    expect(variables.query.offset).toBe(40);
    expect(variables.query.limit).toBe(20);
    expect(variables.query.order[0]).toEqual({ field: 'email', dir: 'desc' });
    expect(variables.query.relations).toBeDefined();
    expect(resolved.workingState.state).toMatchObject({ page: 2, size: 20 });
  });

  it('compiles the typed filter tree with the module columns into the exact where', () => {
    const filter = encodeFilterTree({
      and: [
        {
          or: [
            { c: 'email', o: 'contains', v: 'a' },
            { c: 'username', o: 'equals', v: 'b' },
          ],
        },
        { c: 'type', o: 'in', v: ['SERVICE'] },
      ],
    });
    TestBed.runInInjectionContext(() =>
      accountListResolver(listRoute({ filter }), {} as RouterStateSnapshot),
    );

    const variables = query.mock.calls[0][0].variables as { query: { where: unknown } };
    expect(variables.query.where).toEqual({
      and: [
        { or: [{ email: { iLike: '%a%' } }, { username: { eq: 'b' } }] },
        { type: { in: ['SERVICE'] } },
      ],
    });
  });
});
