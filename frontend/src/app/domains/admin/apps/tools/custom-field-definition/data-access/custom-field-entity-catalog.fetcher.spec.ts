import '@angular/compiler';
import { Injector, runInInjectionContext } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import {
  fetchCustomFieldEntityCatalogOptions,
  parseEntityCatalogOptions,
} from './custom-field-entity-catalog.fetcher';

describe('parseEntityCatalogOptions', () => {
  it('parses a JSON-stringified {value,label}[] into Option[]', () => {
    const raw = JSON.stringify([
      { value: 'IamTag', label: 'Tags' },
      { value: 'IamAccount', label: 'Accounts' },
    ]);

    expect(parseEntityCatalogOptions(raw)).toEqual([
      { value: 'IamTag', label: 'Tags' },
      { value: 'IamAccount', label: 'Accounts' },
    ]);
  });

  it('returns an empty array for null/undefined (key missing or inactive)', () => {
    expect(parseEntityCatalogOptions(null)).toEqual([]);
    expect(parseEntityCatalogOptions(undefined)).toEqual([]);
  });

  it('returns an empty array for malformed JSON — never throws', () => {
    expect(parseEntityCatalogOptions('{not json')).toEqual([]);
  });

  it('drops entries missing a string value or label — never renders a broken option', () => {
    const raw = JSON.stringify([
      { value: 'IamTag', label: 'Tags' },
      { value: 'IamAccount' },
      { label: 'No value' },
      null,
      'not-an-object',
    ]);

    expect(parseEntityCatalogOptions(raw)).toEqual([{ value: 'IamTag', label: 'Tags' }]);
  });

  it('returns an empty array when the parsed JSON is not an array', () => {
    expect(parseEntityCatalogOptions(JSON.stringify({ value: 'IamTag', label: 'Tags' }))).toEqual(
      [],
    );
  });
});

describe('fetchCustomFieldEntityCatalogOptions', () => {
  function makeInjector(response: { data: Record<string, unknown> }) {
    const apolloQuerySpy = vi.fn((_args: { variables: { query?: unknown } }) => of(response));
    const injector = Injector.create({
      providers: [{ provide: Apollo, useValue: { query: apolloQuerySpy } }],
    });
    return { injector, apolloQuerySpy };
  }

  it('queries the catalog key-value entry and maps its value to Option[]', () => {
    const { injector, apolloQuerySpy } = makeInjector({
      data: {
        object: {
          id: 'kv-1',
          key: 'tools.customField.entityCatalog',
          value: JSON.stringify([{ value: 'IamTag', label: 'Tags' }]),
        },
      },
    });

    let result: unknown;
    runInInjectionContext(injector, () => fetchCustomFieldEntityCatalogOptions()).subscribe(
      (options) => (result = options),
    );

    expect(apolloQuerySpy).toHaveBeenCalledTimes(1);
    const callArgs = apolloQuerySpy.mock.calls[0][0] as { variables: { query: unknown } };
    expect(callArgs.variables.query).toEqual({
      where: { key: { eq: 'tools.customField.entityCatalog' } },
    });
    expect(result).toEqual([{ value: 'IamTag', label: 'Tags' }]);
  });

  it('resolves to an empty array when the key-value entry does not exist', () => {
    const { injector } = makeInjector({ data: { object: null } });

    let result: unknown;
    runInInjectionContext(injector, () => fetchCustomFieldEntityCatalogOptions()).subscribe(
      (options) => (result = options),
    );

    expect(result).toEqual([]);
  });
});
