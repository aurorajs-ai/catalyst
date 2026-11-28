import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import type { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { firstValueFrom, of, type Observable } from 'rxjs';
import { procedureListResolver } from './procedure.resolvers';

function listRoute(params: Record<string, string>): ActivatedRouteSnapshot {
  return {
    queryParamMap: { get: (key: string) => params[key] ?? null },
  } as unknown as ActivatedRouteSnapshot;
}

describe('procedureListResolver', () => {
  const query = vi.fn();

  beforeEach(() => {
    query.mockReset();
    query.mockReturnValue(of({ data: {} }));
    TestBed.configureTestingModule({ providers: [{ provide: Apollo, useValue: { query } }] });
  });

  it('builds the query from ?page=2&size=20&sort=-name and returns the resolved state', async () => {
    const result = TestBed.runInInjectionContext(() =>
      procedureListResolver(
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
});
