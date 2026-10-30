import '@angular/compiler';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CurrentAccountService } from '@aurora/modules/authentication';
import { provideTransloco, type TranslocoLoader } from '@jsverse/transloco';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { ManualHelpPanel } from './manual-help-panel.component';
import { ManualHelpService } from './manual-help.service';

const RESULTS: Record<string, unknown[]> = {
  'block account': [
    {
      id: 'iam.users--block',
      chapterId: 'iam.users',
      title: 'Block a user',
      route: '/iam/users',
      excerpt: 'Blocked accounts cannot sign in',
    },
  ],
  'unlock user': [
    {
      id: 'iam.users--unlock',
      chapterId: 'iam.users',
      title: 'Unlock a user',
      route: '/iam/users',
      excerpt: 'Unlock restores access',
    },
  ],
  nothing: [],
};

const CHAPTER = {
  id: 'iam.users',
  title: 'Users',
  sections: [{ id: 'iam.users--block', title: 'Block a user', html: '<p>Chapter body</p>' }],
};

class EmptyLoader implements TranslocoLoader {
  getTranslation() {
    return of({});
  }
}

@Component({
  imports: [ManualHelpPanel],
  template: `
    <au-manual-help-panel />
  `,
})
class ScreenHost {}

interface Operation {
  query: { definitions: readonly unknown[] };
  variables: { lang: string; query: string };
}

const operationName = (options: Operation) =>
  (options.query.definitions[0] as { name: { value: string } }).name.value;

async function settle(fixture: { detectChanges(): void; whenStable(): Promise<unknown> }) {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  await fixture.whenStable();
}

async function setup() {
  const query = vi.fn((options: Operation) =>
    operationName(options) === 'ManualSearch'
      ? of({ data: { manualSearch: RESULTS[options.variables.query] ?? [] } })
      : of({ data: { manualChapter: CHAPTER } }),
  );
  const mutate = vi.fn((_options: Operation) => of({ data: { manualReportSearchNoClick: true } }));

  TestBed.configureTestingModule({
    providers: [
      { provide: Apollo, useValue: { query, mutate } },
      {
        provide: CurrentAccountService,
        useValue: {
          accountId: signal('account-1'),
          metaList: () => signal([]),
          addMetaItems: vi.fn(),
        },
      },
      provideTransloco({
        config: { availableLangs: ['en'], defaultLang: 'en', prodMode: true },
        loader: EmptyLoader,
      }),
    ],
  });

  const fixture = TestBed.createComponent(ScreenHost);
  fixture.detectChanges();
  await fixture.whenStable();
  const help = TestBed.inject(ManualHelpService);
  help.openHelp('iam.users');
  await settle(fixture);
  return { fixture, help, query, mutate };
}

const panel = () =>
  document.body.querySelector('.cdk-overlay-container [data-testid="manual-help-panel"]')!;

async function search(fixture: Parameters<typeof settle>[0], text: string) {
  const input = panel().querySelector<HTMLInputElement>('[data-testid="manual-search-input"]')!;
  input.value = text;
  input.dispatchEvent(new Event('input'));
  panel().querySelector('form')!.dispatchEvent(new Event('submit'));
  await settle(fixture);
}

const clickFirstResult = () =>
  panel().querySelector<HTMLElement>('[data-testid="manual-search-result"]')!.click();

const searchCalls = (query: ReturnType<typeof vi.fn>) =>
  query.mock.calls.filter(([options]) => operationName(options as Operation) === 'ManualSearch');

const reportedQueries = (mutate: ReturnType<typeof vi.fn>) =>
  mutate.mock.calls.map(([options]) => (options as Operation).variables.query);

describe('ManualHelpPanel search', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
    document.body.querySelectorAll('.cdk-overlay-container').forEach((node) => node.remove());
  });

  it('sends manualSearch with the active language and the typed query', async () => {
    const { fixture, query } = await setup();

    await search(fixture, 'block account');

    expect(searchCalls(query)).toHaveLength(1);
    expect((searchCalls(query)[0][0] as Operation).variables).toEqual({
      lang: 'en',
      query: 'block account',
    });
  });

  it('renders each result with its title and excerpt', async () => {
    const { fixture } = await setup();

    await search(fixture, 'block account');

    const items = panel().querySelectorAll('[data-testid="manual-search-result"]');
    expect(items).toHaveLength(1);
    expect(items[0].textContent).toContain('Block a user');
    expect(items[0].textContent).toContain('Blocked accounts cannot sign in');
  });

  it('opens the chapter of a clicked result', async () => {
    const { fixture, help } = await setup();
    help.openHelp('iam.roles');
    await settle(fixture);
    await search(fixture, 'block account');

    clickFirstResult();
    await settle(fixture);

    expect(help.chapterId()).toBe('iam.users');
    expect(panel().querySelector('[data-testid="manual-search-result"]')).toBeNull();
    expect(panel().textContent).toContain('Chapter body');
  });

  it('reports the previous query when a new search follows results without a click', async () => {
    const { fixture, mutate } = await setup();
    await search(fixture, 'block account');
    expect(mutate).not.toHaveBeenCalled();

    await search(fixture, 'unlock user');

    expect(mutate).toHaveBeenCalledTimes(1);
    expect((mutate.mock.calls[0][0] as Operation).variables).toEqual({
      lang: 'en',
      query: 'block account',
    });
  });

  it('reports the query when the panel closes after results without a click', async () => {
    const { fixture, help, mutate } = await setup();
    await search(fixture, 'block account');

    help.close();
    await settle(fixture);

    expect(reportedQueries(mutate)).toEqual(['block account']);
  });

  it('does not report a search whose result was clicked', async () => {
    const { fixture, help, mutate } = await setup();
    await search(fixture, 'block account');
    clickFirstResult();
    await settle(fixture);

    await search(fixture, 'unlock user');
    help.close();
    await settle(fixture);

    // Only the second search (never clicked) is reported, once, on close.
    expect(reportedQueries(mutate)).toEqual(['unlock user']);
  });

  it('never reports a search that returned no results', async () => {
    const { fixture, help, mutate } = await setup();

    await search(fixture, 'nothing');
    expect(panel().querySelector('[data-testid="manual-search-empty"]')).not.toBeNull();
    await search(fixture, 'block account');
    help.close();
    await settle(fixture);

    expect(reportedQueries(mutate)).toEqual(['block account']);
  });

  it('does not send the same report twice', async () => {
    const { fixture, help, mutate } = await setup();
    await search(fixture, 'block account');

    help.close();
    await settle(fixture);
    help.openHelp('iam.users');
    await settle(fixture);
    help.close();
    await settle(fixture);

    expect(mutate).toHaveBeenCalledTimes(1);
  });
});
