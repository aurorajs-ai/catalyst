import '@angular/compiler';
import { Injector, runInInjectionContext } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import { fetchCustomFieldEntityCatalogOptions } from './custom-field-entity-catalog.fetcher';

describe('fetchCustomFieldEntityCatalogOptions', () => {
  function makeInjector(response: { data: Record<string, unknown> }) {
    const apolloQuerySpy = vi.fn((_args: { variables: { query?: unknown } }) => of(response));
    const injector = Injector.create({
      providers: [{ provide: Apollo, useValue: { query: apolloQuerySpy } }],
    });
    return { injector, apolloQuerySpy };
  }

  it('queries active custom-field entities and maps them to Option[] (label present)', () => {
    const { injector, apolloQuerySpy } = makeInjector({
      data: {
        objects: [
          { id: 'e-1', entityType: 'IamTag', label: 'Tags', isActive: true },
          { id: 'e-2', entityType: 'IamAccount', label: 'Accounts', isActive: true },
        ],
      },
    });

    let result: unknown;
    runInInjectionContext(injector, () => fetchCustomFieldEntityCatalogOptions()).subscribe(
      (options) => (result = options),
    );

    expect(apolloQuerySpy).toHaveBeenCalledTimes(1);
    const callArgs = apolloQuerySpy.mock.calls[0][0] as { variables: { query: unknown } };
    expect(callArgs.variables.query).toEqual({ where: { isActive: { eq: true } } });
    expect(result).toEqual([
      { value: 'IamTag', label: 'Tags' },
      { value: 'IamAccount', label: 'Accounts' },
    ]);
  });

  it('falls back to entityType as the label when label is null (would fail if the fallback were dropped)', () => {
    const { injector } = makeInjector({
      data: {
        objects: [{ id: 'e-1', entityType: 'IamAccount', label: null, isActive: true }],
      },
    });

    let result: unknown;
    runInInjectionContext(injector, () => fetchCustomFieldEntityCatalogOptions()).subscribe(
      (options) => (result = options),
    );

    expect(result).toEqual([{ value: 'IamAccount', label: 'IamAccount' }]);
  });

  it('resolves to an empty array when no active entities are registered', () => {
    const { injector } = makeInjector({ data: { objects: [] } });

    let result: unknown;
    runInInjectionContext(injector, () => fetchCustomFieldEntityCatalogOptions()).subscribe(
      (options) => (result = options),
    );

    expect(result).toEqual([]);
  });
});
