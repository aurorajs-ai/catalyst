import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import type { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { encodeFilterTree } from '@aurora';
import { DataTableViewsStore, NoDataTableViewsStore } from '@aurora/components';
import { Apollo } from 'apollo-angular';
import { firstValueFrom, of, type Observable } from 'rxjs';
import { migrationListResolver } from './migration.resolvers';

function listRoute(params: Record<string, string>): ActivatedRouteSnapshot {
  return {
    queryParamMap: { get: (key: string) => params[key] ?? null },
  } as unknown as ActivatedRouteSnapshot;
}

describe('migrationListResolver', () => {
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

  it('builds the query from ?page=2&size=20&sort=-name and returns the resolved state', async () => {
    const result = TestBed.runInInjectionContext(() =>
      migrationListResolver(
        listRoute({ page: '2', size: '20', sort: '-name' }),
        {} as RouterStateSnapshot,
      ),
    );
    const resolved = (await firstValueFrom(result as Observable<unknown>)) as {
      workingState: { state: { page: number; size: number } };
    };

    const variables = query.mock.calls[0][0].variables as {
      query: { offset: number; limit: number; order: unknown[] };
    };
    expect(variables.query.offset).toBe(40);
    expect(variables.query.limit).toBe(20);
    expect(variables.query.order[0]).toEqual({ field: 'name', dir: 'desc' });
    expect(resolved.workingState.state).toMatchObject({ page: 2, size: 20 });
  });

  it('compiles the typed filter tree with the module columns into the exact where', () => {
    const filter = encodeFilterTree({
      and: [
        {
          or: [
            { c: 'name', o: 'contains', v: 'add' },
            { c: 'executionOrder', o: 'equals', v: '2' },
          ],
        },
        { c: 'isActive', o: 'equals', v: 'true' },
      ],
    });
    TestBed.runInInjectionContext(() =>
      migrationListResolver(listRoute({ filter }), {} as RouterStateSnapshot),
    );

    const variables = query.mock.calls[0][0].variables as { query: { where: unknown } };
    expect(variables.query.where).toEqual({
      and: [
        { or: [{ name: { iLike: '%add%' } }, { executionOrder: { eq: 2 } }] },
        { isActive: { eq: true } },
      ],
    });
  });
});
