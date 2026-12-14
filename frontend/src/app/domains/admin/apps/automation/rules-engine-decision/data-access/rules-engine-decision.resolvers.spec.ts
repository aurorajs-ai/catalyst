import { TestBed } from '@angular/core/testing';
import { convertToParamMap, type ActivatedRouteSnapshot } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { firstValueFrom, isObservable, of, type Observable } from 'rxjs';
import { rulesEngineDecisionDetailResolver } from './rules-engine-decision.resolvers';

describe('rulesEngineDecisionDetailResolver', () => {
  const query = vi.fn();

  afterEach(() => TestBed.resetTestingModule());

  it('asks for the entity and the account, which the server only loads when they are named', async () => {
    query
      .mockReset()
      .mockReturnValue(
        of({ data: { object: { id: 'decision-1', entity: { label: 'E' }, account: null } } }),
      );
    TestBed.configureTestingModule({ providers: [{ provide: Apollo, useValue: { query } }] });
    const route = { paramMap: convertToParamMap({ id: 'decision-1' }) } as ActivatedRouteSnapshot;

    const result = TestBed.runInInjectionContext(() =>
      rulesEngineDecisionDetailResolver(route, undefined as never),
    );
    await firstValueFrom(result as Observable<unknown>);

    expect(isObservable(result)).toBe(true);
    const { variables } = query.mock.calls[0][0] as {
      variables: { id: string; constraint: unknown };
    };
    expect(variables.id).toBe('decision-1');
    expect(variables.constraint).toEqual({ relations: { entity: true, account: true } });
  });
});
