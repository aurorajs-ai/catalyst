import '@angular/compiler';
import { Injector, runInInjectionContext } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import { fetchCustomFieldCatalog } from './custom-field-catalog.fetcher';

describe('fetchCustomFieldCatalog', () => {
  function makeInjector(responses: ReadonlyArray<{ data: Record<string, unknown> }>) {
    let call = 0;
    const apolloQuerySpy = vi.fn(
      (_args: { variables: { constraint?: unknown } }) => of(responses[call++]),
    );
    const injector = Injector.create({
      providers: [{ provide: Apollo, useValue: { query: apolloQuerySpy } }],
    });
    return { injector, apolloQuerySpy };
  }

  it('requests group eager-loading when fetching definitions (fix for finding #7)', () => {
    const { injector, apolloQuerySpy } = makeInjector([
      { data: { objects: [{ id: 'ge-1', groupId: 'g1' }] } }, // group-entity list
      { data: { objects: [] } }, // definitions list
    ]);

    let result: unknown;
    runInInjectionContext(injector, () => fetchCustomFieldCatalog('IamTag')).subscribe(
      (catalog) => (result = catalog),
    );

    expect(apolloQuerySpy).toHaveBeenCalledTimes(2);
    const definitionsCallArgs = apolloQuerySpy.mock.calls[1][0];
    // The GraphQL field selection alone (`group { ... }` in `fields`) does NOT eager-load the
    // relation (project gotcha: GraphQL selection ≠ Sequelize/Drizzle include) — without this
    // constraint, `definition.group` resolves to `null` and the capture form's section header
    // falls back to the raw `groupId` UUID.
    expect(definitionsCallArgs.variables.constraint).toEqual({ relations: { group: true } });
    expect(result).toEqual({ groupIds: ['g1'], entries: [] });
  });

  it('skips the definitions/options queries entirely when there are no associated groups', () => {
    const { injector, apolloQuerySpy } = makeInjector([{ data: { objects: [] } }]);

    let result: unknown;
    runInInjectionContext(injector, () => fetchCustomFieldCatalog('IamTag')).subscribe(
      (catalog) => (result = catalog),
    );

    expect(apolloQuerySpy).toHaveBeenCalledTimes(1);
    expect(result).toEqual({ groupIds: [], entries: [] });
  });
});
