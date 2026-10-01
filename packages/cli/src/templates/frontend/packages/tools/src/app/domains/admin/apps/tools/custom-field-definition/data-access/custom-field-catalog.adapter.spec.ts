/**
 * Tests for `CustomFieldCatalogToolsAdapter` (complete-custom-fields-capability, task 3.2,
 * perf-fixed in a task 3.5 follow-up) — the `tools`-domain adapter for the
 * `CustomFieldCatalogService` port. `fetch()` now loads its query + mapping logic via a genuine
 * dynamic `import()` of `./custom-field-catalog.tools-query` (the fix for the ~390 KB the
 * adapter used to add to the application's INITIAL bundle — see that file's header comment), so
 * every assertion here awaits the emitted value instead of reading it synchronously.
 *
 * Carries forward the query mechanics of the retired `fetchCustomFieldCatalog` free function
 * (array-contains group resolution, skip definitions/options when nothing is associated), but
 * maps the result into the port's local `CustomFieldCatalog` shape (`{ groups: [{ groupId,
 * label, icon, sort, definitions: [...] }] }`) instead of the old `{ groupIds, entries }` shape —
 * the mapping is this adapter's whole reason to exist (HR-PORTS-001: `@aurora` cannot know about
 * `Tools*` types, so something in `tools` must translate). Exercising this through the REAL
 * adapter (not the extracted `fetchCustomFieldCatalogFromTools` function in isolation) also
 * proves the dynamic-import wiring itself works end to end.
 */
import '@angular/compiler';
import { Injector, runInInjectionContext } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Apollo } from 'apollo-angular';
import { firstValueFrom, of } from 'rxjs';
import { vi } from 'vitest';

vi.mock('environments/environment', () => ({
  environment: { lang: { base: 'en', fallback: 'en', langs: ['en', 'es'] } },
}));

import { CustomFieldCatalogToolsAdapter } from './custom-field-catalog.adapter';

function makeAdapter(apolloMock: {
  query: ReturnType<typeof vi.fn>;
}): CustomFieldCatalogToolsAdapter {
  TestBed.configureTestingModule({
    providers: [CustomFieldCatalogToolsAdapter, { provide: Apollo, useValue: apolloMock }],
  });
  return TestBed.inject(CustomFieldCatalogToolsAdapter);
}

function makeApolloMock(responses: ReadonlyArray<{ data: Record<string, unknown> }>) {
  let call = 0;
  const query = vi.fn((_args: { variables: { query?: unknown; constraint?: unknown } }) =>
    of(responses[call++]),
  );
  return { query };
}

describe('CustomFieldCatalogToolsAdapter', () => {
  it('resolves groups by entityTypes array-contains (remodel-custom-field-group-association D2)', async () => {
    const apolloMock = makeApolloMock([{ data: { objects: [] } }]);
    const adapter = makeAdapter(apolloMock);

    const result = await firstValueFrom(adapter.fetch('FixtureCustomFieldParent'));

    const groupsCallArgs = apolloMock.query.mock.calls[0][0] as { variables: { query: unknown } };
    expect(groupsCallArgs.variables.query).toEqual({
      where: { entityTypes: { contains: 'FixtureCustomFieldParent' } },
    });
    // Non-tautological: a wrong query key/shape would leave this assertion unmet.
    expect(result).toEqual({ groups: [] });
  });

  it('skips the definitions/options queries entirely when there are no associated groups', async () => {
    const apolloMock = makeApolloMock([{ data: { objects: [] } }]);
    const adapter = makeAdapter(apolloMock);

    const result = await firstValueFrom(adapter.fetch('IamTag'));

    expect(apolloMock.query).toHaveBeenCalledTimes(1);
    expect(result).toEqual({ groups: [] });
  });

  it('maps a TEXT definition into the local CustomFieldCatalog shape, resolving labels via the base panel language', async () => {
    const apolloMock = makeApolloMock([
      {
        data: {
          objects: [
            {
              id: 'g1',
              rowId: 1,
              labelI18n: { en: 'Group One' },
              icon: 'lucide-star',
              sort: 2,
              isTab: true,
              headerClasses: 'text-base',
              translatedLocales: ['en'],
            },
          ],
        },
      },
      {
        data: {
          objects: [
            {
              id: 'd1',
              rowId: 10,
              groupId: 'g1',
              key: 'contact',
              labelI18n: { en: 'Contact' },
              type: 'TEXT',
              scale: null,
              required: true,
              searchable: true,
              filterable: false,
              sort: 1,
              classes: 'md:col-span-4',
              translatedLocales: ['en'],
            },
          ],
        },
      },
    ]);
    const adapter = makeAdapter(apolloMock);

    const result = await firstValueFrom(adapter.fetch('IamTag'));

    // No option-eligible definition → the third (options) query never fires.
    expect(apolloMock.query).toHaveBeenCalledTimes(2);
    // Non-tautological: a wrong field mapping (e.g. reading `code` instead of `key`, or not
    // resolving `labelI18n` through the base-language fallback) produces a different shape.
    expect(result).toEqual({
      groups: [
        {
          groupId: 'g1',
          rowId: 1,
          label: 'Group One',
          icon: 'lucide-star',
          sort: 2,
          isTab: true,
          headerClasses: 'text-base',
          definitions: [
            {
              definitionId: 'd1',
              rowId: 10,
              key: 'contact',
              type: 'text',
              label: 'Contact',
              required: true,
              searchable: true,
              filterable: false,
              scale: null,
              sort: 1,
              classes: 'md:col-span-4',
            },
          ],
        },
      ],
    });
  });

  it('maps a SELECT definition and resolves its option catalog', async () => {
    const apolloMock = makeApolloMock([
      {
        data: {
          objects: [
            {
              id: 'g1',
              rowId: 2,
              labelI18n: { en: 'Group' },
              icon: null,
              sort: null,
              isTab: false,
              headerClasses: null,
              translatedLocales: ['en'],
            },
          ],
        },
      },
      {
        data: {
          objects: [
            {
              id: 'd1',
              rowId: 20,
              groupId: 'g1',
              key: 'channel',
              labelI18n: { en: 'Channel' },
              type: 'SELECT',
              scale: null,
              required: false,
              searchable: true,
              filterable: true,
              sort: null,
              classes: null,
              translatedLocales: ['en'],
            },
          ],
        },
      },
      {
        data: {
          objects: [
            {
              id: 'o1',
              definitionId: 'd1',
              code: 'email',
              labelI18n: { en: 'Email' },
              translatedLocales: ['en'],
            },
          ],
        },
      },
    ]);
    const adapter = makeAdapter(apolloMock);

    const result = await firstValueFrom(adapter.fetch('IamTag'));

    expect(apolloMock.query).toHaveBeenCalledTimes(3);
    const optionsCallArgs = apolloMock.query.mock.calls[2][0] as { variables: { query: unknown } };
    expect(optionsCallArgs.variables.query).toEqual({ where: { definitionId: { in: ['d1'] } } });
    expect(result).toEqual({
      groups: [
        {
          groupId: 'g1',
          rowId: 2,
          label: 'Group',
          icon: null,
          sort: null,
          isTab: false,
          headerClasses: null,
          definitions: [
            {
              definitionId: 'd1',
              rowId: 20,
              key: 'channel',
              type: 'select',
              label: 'Channel',
              required: false,
              searchable: true,
              filterable: true,
              scale: null,
              sort: null,
              classes: null,
              options: [{ id: 'o1', label: 'Email' }],
            },
          ],
        },
      ],
    });
  });

  it('is injectable directly via runInInjectionContext as the fetcher was, for symmetry with a call site outside a component', async () => {
    const apolloMock = makeApolloMock([{ data: { objects: [] } }]);
    const injector = Injector.create({
      providers: [
        { provide: CustomFieldCatalogToolsAdapter, useClass: CustomFieldCatalogToolsAdapter },
        { provide: Apollo, useValue: apolloMock },
      ],
    });

    const result = await firstValueFrom(
      runInInjectionContext(injector, () =>
        injector.get(CustomFieldCatalogToolsAdapter).fetch('IamTag'),
      ),
    );

    expect(result).toEqual({ groups: [] });
  });
});
