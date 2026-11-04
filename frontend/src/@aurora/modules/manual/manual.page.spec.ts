import '@angular/compiler';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { CurrentAccountService } from '@aurora/modules/authentication';
import { provideTransloco, type TranslocoLoader } from '@jsverse/transloco';
import { Apollo } from 'apollo-angular';
import { isObservable, of, Subject, type Observable } from 'rxjs';
import { vi } from 'vitest';
import ManualPage from './manual.page';
import { ManualService } from './manual.service';

const INDEX = [
  { id: 'general.welcome', title: 'Welcome', route: null },
  { id: 'iam.users', title: 'Users', route: '/iam/users' },
];

const CHAPTERS: Record<string, unknown> = {
  'general.welcome': {
    id: 'general.welcome',
    title: 'Welcome',
    sections: [
      {
        id: 'general.welcome--hello',
        title: 'Hello',
        html: '<p>Hello there</p><p><a href="/manual/iam.users#iam.users--roles">roles</a></p>',
      },
    ],
  },
  'iam.users': {
    id: 'iam.users',
    title: 'Users',
    sections: [
      { id: 'iam.users.intro', title: 'Users', html: '<p>Manage the users</p>' },
      { id: 'iam.users--create', title: 'Create a user', html: '<p>Press the button</p>' },
      { id: 'iam.users--roles', title: 'Assign roles', html: '<p>Pick roles</p>' },
    ],
  },
};

class EmptyLoader implements TranslocoLoader {
  getTranslation() {
    return of({});
  }
}

const SEARCH_RESULTS = [
  {
    id: 'iam.users--roles',
    chapterId: 'iam.users',
    title: 'Assign roles',
    route: '/iam/users',
    excerpt: 'Pick roles',
  },
];

async function open(url: string, index: unknown[] | Observable<unknown> = INDEX) {
  const query = vi.fn(
    (options: {
      query: { definitions: readonly unknown[] };
      variables: { lang: string; id?: string };
    }) => {
      if (
        (options.query.definitions[0] as { name?: { value: string } }).name?.value ===
        'ManualSearch'
      ) {
        return of({ data: { manualSearch: SEARCH_RESULTS } });
      }
      const id = options.variables.id;
      if (id === undefined) {
        return isObservable(index) ? index : of({ data: { manualIndex: index } });
      }
      // A chapter the backend refuses answers with an error and no data.
      return CHAPTERS[id]
        ? of({ data: { manualChapter: CHAPTERS[id] } })
        : of({ data: undefined, error: new Error('not found') });
    },
  );

  TestBed.configureTestingModule({
    providers: [
      { provide: Apollo, useValue: { query, mutate: vi.fn(() => of({ data: {} })) } },
      { provide: CurrentAccountService, useValue: { accountId: signal('account-1') } },
      provideTransloco({
        config: { availableLangs: ['en'], defaultLang: 'en', prodMode: true },
        loader: EmptyLoader,
      }),
      provideRouter([
        { path: 'manual', component: ManualPage },
        { path: 'manual/:chapterId', component: ManualPage },
      ]),
    ],
  });
  TestBed.inject(ManualService).start();
  TestBed.tick();

  const harness = await RouterTestingHarness.create();
  await harness.navigateByUrl(url, ManualPage);
  await harness.fixture.whenStable();
  harness.detectChanges();
  const root = harness.routeNativeElement as HTMLElement;
  return { root, query, harness };
}

const texts = (nodes: NodeListOf<Element>) => Array.from(nodes).map((n) => n.textContent?.trim());

describe('ManualPage', () => {
  const originalScrollIntoView = Element.prototype.scrollIntoView;

  afterEach(() => {
    Element.prototype.scrollIntoView = originalScrollIntoView;
  });

  it('renders the side index with every chapter the backend returned, in order', async () => {
    const { root } = await open('/manual/iam.users');

    const links = root.querySelectorAll('[data-testid="manual-index"] a');

    expect(texts(links)).toEqual(['Welcome', 'Users']);
    expect(links[1].getAttribute('href')).toBe('/manual/iam.users');
  });

  it('renders the chapter of the url with its sections', async () => {
    const { root, query } = await open('/manual/iam.users');

    expect(root.querySelector('[data-testid="manual-chapter-title"]')?.textContent).toContain(
      'Users',
    );
    expect(root.querySelector('#iam\\.users--create p')?.textContent).toBe('Press the button');
    expect(root.querySelector('#iam\\.users--roles p')?.textContent).toBe('Pick roles');
    expect(query.mock.calls.some((call) => call[0].variables.id === 'iam.users')).toBe(true);
  });

  it('renders a table of contents whose entries are the section titles linking to their anchors', async () => {
    const { root } = await open('/manual/iam.users');

    const entries = root.querySelectorAll('[data-testid="manual-toc"] a');

    expect(texts(entries)).toEqual(['Create a user', 'Assign roles']);
    expect(entries[0].getAttribute('href')).toBe('#iam.users--create');
    expect(entries[1].getAttribute('href')).toBe('#iam.users--roles');
  });

  it('renders the introduction under the chapter title, with no heading of its own', async () => {
    const { root } = await open('/manual/iam.users');

    const intro = root.querySelector('#iam\\.users\\.intro');

    expect(intro?.querySelector('p')?.textContent).toBe('Manage the users');
    expect(intro?.querySelector('h3')).toBeNull();
    expect(root.querySelector('#iam\\.users--create h3')?.textContent).toContain('Create a user');
  });

  it('opens the first chapter of the index when the url names none', async () => {
    const { root } = await open('/manual');

    expect(root.querySelector('[data-testid="manual-chapter-title"]')?.textContent).toContain(
      'Welcome',
    );
  });

  it('shows the not-found state and no content for a chapter the backend refuses', async () => {
    const { root } = await open('/manual/hr.payroll');

    expect(root.querySelector('[data-testid="manual-not-found"]')).not.toBeNull();
    expect(root.querySelector('[data-testid="manual-chapter-title"]')).toBeNull();
    expect(root.querySelector('[data-testid="manual-toc"]')).toBeNull();
    expect(root.querySelector('section')).toBeNull();
  });

  it('shows the loading skeleton, not the not-found state, until the index arrives', async () => {
    const index$ = new Subject<unknown>();
    const { root, harness } = await open('/manual', index$);

    expect(root.querySelector('[data-testid="manual-not-found"]')).toBeNull();
    expect(root.querySelector('hlm-skeleton')).not.toBeNull();

    index$.next({ data: { manualIndex: INDEX } });
    index$.complete();
    await harness.fixture.whenStable();
    harness.detectChanges();
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(root.querySelector('hlm-skeleton')).toBeNull();
    expect(root.querySelector('[data-testid="manual-chapter-title"]')?.textContent).toContain(
      'Welcome',
    );
  });

  it('shows the not-found state when the index arrived empty', async () => {
    const { root } = await open('/manual', []);

    expect(root.querySelector('hlm-skeleton')).toBeNull();
    expect(root.querySelector('[data-testid="manual-not-found"]')).not.toBeNull();
  });

  it('navigates with the router to the chapter of an internal link and scrolls to its section', async () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    const { root, harness } = await open('/manual/general.welcome');

    root.querySelector<HTMLAnchorElement>('#general\\.welcome--hello a')!.click();
    for (let i = 0; i < 3; i++) {
      await harness.fixture.whenStable();
      harness.detectChanges();
    }

    expect(TestBed.inject(Router).url).toBe('/manual/iam.users#iam.users--roles');
    expect(scrollIntoView).toHaveBeenCalled();
    expect(scrollIntoView.mock.contexts.at(-1)).toBe(root.querySelector('#iam\\.users--roles'));
  });

  it('scrolls to the section of the address fragment once the chapter renders (reload, back, forward)', async () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    const { root, harness } = await open('/manual/iam.users#iam.users--roles');
    for (let i = 0; i < 3; i++) {
      await harness.fixture.whenStable();
      harness.detectChanges();
    }

    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView.mock.contexts[0]).toBe(root.querySelector('#iam\\.users--roles'));
  });

  it('keeps the pending section until the target chapter is the rendered one', async () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    const { root, harness } = await open('/manual/general.welcome');

    root.querySelector<HTMLAnchorElement>('#general\\.welcome--hello a')!.click();
    // Effects and a render run while the router navigation is still pending.
    harness.detectChanges();
    harness.detectChanges();
    expect(scrollIntoView).not.toHaveBeenCalled();

    for (let i = 0; i < 3; i++) {
      await harness.fixture.whenStable();
      harness.detectChanges();
    }

    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView.mock.contexts.at(-1)).toBe(root.querySelector('#iam\\.users--roles'));
  });

  describe('search', () => {
    const settle = async (harness: {
      fixture: { whenStable(): Promise<unknown> };
      detectChanges(): void;
    }) => {
      for (let i = 0; i < 3; i++) {
        await harness.fixture.whenStable();
        harness.detectChanges();
      }
    };

    async function search(root: HTMLElement, harness: Parameters<typeof settle>[0], text: string) {
      const input = root.querySelector<HTMLInputElement>('[data-testid="manual-search-input"]')!;
      input.value = text;
      input.dispatchEvent(new Event('input'));
      root.querySelector('form[role="search"]')!.dispatchEvent(new Event('submit'));
      await settle(harness);
    }

    it('replaces the chapter column with the results and keeps the index visible', async () => {
      const { root, harness } = await open('/manual/general.welcome');

      await search(root, harness, 'roles');

      expect(root.querySelectorAll('[data-testid="manual-search-result"]')).toHaveLength(1);
      expect(root.querySelector('[data-testid="manual-chapter-title"]')).toBeNull();
      expect(root.querySelector('#general\\.welcome--hello')).toBeNull();
      expect(root.querySelector('[data-testid="manual-index"]')).not.toBeNull();
    });

    it('opens a result at the address of its section and scrolls to it', async () => {
      const scrollIntoView = vi.fn();
      Element.prototype.scrollIntoView = scrollIntoView;
      const { root, harness } = await open('/manual/general.welcome');
      await search(root, harness, 'roles');

      root.querySelector<HTMLElement>('[data-testid="manual-search-result"]')!.click();
      await settle(harness);

      expect(TestBed.inject(Router).url).toBe('/manual/iam.users#iam.users--roles');
      expect(root.querySelector('[data-testid="manual-search-result"]')).toBeNull();
      expect(scrollIntoView.mock.contexts.at(-1)).toBe(root.querySelector('#iam\\.users--roles'));
    });

    it('scrolls once to a result in another section of the chapter on screen', async () => {
      const scrollIntoView = vi.fn();
      Element.prototype.scrollIntoView = scrollIntoView;
      const { root, harness } = await open('/manual/iam.users');
      await settle(harness);
      scrollIntoView.mockClear();
      await search(root, harness, 'roles');

      root.querySelector<HTMLElement>('[data-testid="manual-search-result"]')!.click();
      await settle(harness);

      expect(TestBed.inject(Router).url).toBe('/manual/iam.users#iam.users--roles');
      expect(scrollIntoView).toHaveBeenCalledTimes(1);
    });

    it('scrolls to a result whose address is the current one, which the router ignores', async () => {
      const scrollIntoView = vi.fn();
      Element.prototype.scrollIntoView = scrollIntoView;
      const { root, harness } = await open('/manual/iam.users#iam.users--roles');
      await settle(harness);
      scrollIntoView.mockClear();
      await search(root, harness, 'roles');

      root.querySelector<HTMLElement>('[data-testid="manual-search-result"]')!.click();
      await settle(harness);

      expect(TestBed.inject(Router).url).toBe('/manual/iam.users#iam.users--roles');
      expect(scrollIntoView).toHaveBeenCalledTimes(1);
      expect(scrollIntoView.mock.contexts[0]).toBe(root.querySelector('#iam\\.users--roles'));
    });

    it('shows the chapter again when the clear button empties the search', async () => {
      const { root, harness } = await open('/manual/general.welcome');
      await search(root, harness, 'roles');

      root.querySelector<HTMLButtonElement>('button[aria-label="ClearSearch"]')!.click();
      await settle(harness);

      expect(root.querySelector('[data-testid="manual-search-result"]')).toBeNull();
      expect(root.querySelector('#general\\.welcome--hello')).not.toBeNull();
    });

    it('shows the chapter again when the user deletes the text of the search box', async () => {
      const { root, harness } = await open('/manual/general.welcome');
      await search(root, harness, 'roles');

      const input = root.querySelector<HTMLInputElement>('[data-testid="manual-search-input"]')!;
      input.value = '';
      input.dispatchEvent(new Event('input'));
      await settle(harness);

      expect(root.querySelector('[data-testid="manual-search-result"]')).toBeNull();
      expect(root.querySelector('#general\\.welcome--hello')).not.toBeNull();
    });

    it('shows the chapter of another index entry instead of the old results', async () => {
      const { root, harness } = await open('/manual/general.welcome');
      await search(root, harness, 'roles');
      expect(root.querySelector('[data-testid="manual-search-result"]')).not.toBeNull();

      root.querySelectorAll<HTMLAnchorElement>('[data-testid="manual-index"] a')[1].click();
      await settle(harness);

      expect(root.querySelector('[data-testid="manual-search-result"]')).toBeNull();
      expect(root.querySelector('[data-testid="manual-chapter-title"]')?.textContent).toContain(
        'Users',
      );
      expect(
        root.querySelector<HTMLInputElement>('[data-testid="manual-search-input"]')!.value,
      ).toBe('');
    });

    it('keeps the index sticky with its own scroll while the chapter scrolls with the document', async () => {
      const { root } = await open('/manual/iam.users');

      const index = root.querySelector('[data-testid="manual-index"]')!;
      expect(index.className).toContain('md:sticky');
      expect(index.className).toContain('md:overflow-y-auto');
    });
  });
});
