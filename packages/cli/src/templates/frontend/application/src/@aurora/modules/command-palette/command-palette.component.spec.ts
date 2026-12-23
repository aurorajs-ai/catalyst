import '@angular/compiler';
import { signal } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { Router } from '@angular/router';
import { GuidedActionRunner } from '@aurora/modules/guided-action';
import { ManualHelpService, ManualService } from '@aurora/modules/manual';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { Apollo } from 'apollo-angular';
import { of, Subject } from 'rxjs';
import { CommandPaletteAssistant } from './command-palette-assistant';
import {
  CommandPaletteNavigation,
  type CommandPaletteNavigationEntry,
} from './command-palette-navigation';
import { CommandPalette } from './command-palette.component';
import { CommandPaletteService } from './command-palette.service';

const KEY_VALUE_ACTION = {
  id: 'create-key-value',
  route: '/tools/key-value',
  kind: 'create',
  label: 'Crear una clave-valor',
  tourId: 'tools.key-value.tour',
};
const ACCOUNT_ACTION = {
  id: 'create-account',
  route: '/iam/account',
  kind: 'create',
  label: 'Crear una cuenta',
  tourId: null,
};

const CHAPTERS = [
  {
    id: 'tools.key-value',
    title: 'Claves y valores',
    route: '/tools/key-value',
    actions: [KEY_VALUE_ACTION],
  },
  { id: 'iam.account', title: 'Cuentas', route: '/iam/account', actions: [ACCOUNT_ACTION] },
  { id: 'iam', title: 'Acceso', route: '/iam', actions: [] },
];

const NAVIGATION: CommandPaletteNavigationEntry[] = [
  { title: 'Claves y valores', context: ['Herramientas'], url: '/tools/key-value' },
  { title: 'Configuración', context: ['Herramientas', 'Ajustes'], url: '/tools/settings' },
  { title: 'Cuentas', context: ['IAM'], url: '/iam/account' },
];

const MANUAL_RESULT = {
  id: 'iam.account--create',
  chapterId: 'iam.account',
  title: 'Crear una cuenta',
  route: '/iam/account',
  excerpt: 'Create an account',
};
const CLAVE_RESULT = {
  id: 'tools.key-value--create',
  chapterId: 'tools.key-value',
  title: 'Crear clave',
  route: '/tools/key-value',
  excerpt: 'Create a key',
};

const EN = {
  'command-palette': {
    Title: 'Command palette',
    Description: 'Search',
    Placeholder: 'Type a command',
    Empty: 'No results',
    Groups: {
      Actions: 'Actions',
      GoTo: 'Go to',
      Manual: 'Manual',
      OnThisScreen: 'On this screen',
    },
    AskAssistant: 'Ask the assistant: {{ text }}',
    ShowMore: 'Show more',
    OpenManual: 'Go to the manual',
  },
};

const FIVE_RESULTS = [1, 2, 3, 4, 5].map((n) => ({
  id: `manual.result-${n}`,
  chapterId: 'iam.account',
  title: `Result ${n}`,
  route: '/iam/account',
  excerpt: `Excerpt ${n}`,
}));

interface Options {
  url?: string;
  assistant?: 'none' | 'on' | 'off';
  manualResults?: (query: string) => unknown;
}

function setup(options: Options = {}) {
  // rxjs `debounceTime` schedules with `setInterval` and compares `Date.now()`; faking only those
  // keeps the rest on real time.
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
  const query = vi.fn((request: { variables: { query: string } }) =>
    options.manualResults
      ? options.manualResults(request.variables.query)
      : of({ data: { manualSearch: [MANUAL_RESULT, CLAVE_RESULT] } }),
  );
  const router = {
    url: options.url ?? '/tools/key-value',
    navigateByUrl: vi.fn().mockResolvedValue(true),
  };
  const runner = { run: vi.fn().mockResolvedValue(true) };
  const manualHelp = { openHelp: vi.fn() };
  const index = signal(CHAPTERS);
  const manual = {
    // The real longest-prefix rule, so a broken rule fails these specs; it reads `this._index`.
    _index: index,
    index,
    actions: signal([KEY_VALUE_ACTION, ACCOUNT_ACTION]),
    chapterForRoute: vi.fn(function (this: unknown, url: string) {
      return ManualService.prototype.chapterForRoute.call(this, url);
    }),
    actionsForChapter: (id: string) => CHAPTERS.find((chapter) => chapter.id === id)?.actions ?? [],
  };
  const chapterForRoute = manual.chapterForRoute;
  const assistant = { isAvailable: signal(options.assistant === 'on'), ask: vi.fn() };
  const entries = signal(NAVIGATION);

  TestBed.configureTestingModule({
    imports: [
      TranslocoTestingModule.forRoot({
        langs: { en: EN, es: {} },
        translocoConfig: { defaultLang: 'en', availableLangs: ['en', 'es'] },
      }),
    ],
    providers: [
      { provide: Apollo, useValue: { query } },
      { provide: Router, useValue: router },
      { provide: GuidedActionRunner, useValue: runner },
      { provide: ManualHelpService, useValue: manualHelp },
      { provide: ManualService, useValue: manual },
      { provide: CommandPaletteNavigation, useValue: { entries } },
      ...(options.assistant && options.assistant !== 'none'
        ? [{ provide: CommandPaletteAssistant, useValue: assistant }]
        : []),
    ],
  });

  const fixture = TestBed.createComponent(CommandPalette);
  const palette = TestBed.inject(CommandPaletteService);
  return { fixture, palette, query, router, runner, manualHelp, assistant, chapterForRoute };
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

async function openPalette(context: ReturnType<typeof setup>): Promise<void> {
  context.palette.open();
  await settle(context.fixture);
}

function searchInput(): HTMLInputElement {
  return document.body.querySelector('input[data-slot="command-input"]') as HTMLInputElement;
}

async function type(context: ReturnType<typeof setup>, text: string): Promise<void> {
  const input = searchInput();
  input.value = text;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  await settle(context.fixture);
}

const groupLabels = () =>
  [...document.body.querySelectorAll('[data-slot="command-group-label"]')].map((element) =>
    element.textContent?.trim(),
  );

const rowTexts = () =>
  [...document.body.querySelectorAll('[data-slot="command-item"]')].map((element) =>
    (element.textContent ?? '').replace(/\s+/g, ' ').trim(),
  );

function row(text: string): HTMLButtonElement {
  const found = [
    ...document.body.querySelectorAll<HTMLButtonElement>('[data-slot="command-item"]'),
  ].find((element) => (element.textContent ?? '').includes(text));
  if (!found) throw new Error(`No row containing "${text}" in: ${rowTexts().join(' | ')}`);
  return found;
}

beforeEach(() => {
  // jsdom has no layout: brain's command scrolls the highlighted row into view.
  Element.prototype.scrollIntoView ??= () => undefined;
});

afterEach(() => {
  vi.useRealTimers();
  document.body.querySelectorAll('.cdk-overlay-container').forEach((element) => element.remove());
});

describe('CommandPalette groups', () => {
  it('shows Actions, Go to and Manual in that order, then the assistant row last', async () => {
    const context = setup({ assistant: 'on' });
    await openPalette(context);

    await type(context, 'clave');
    await vi.advanceTimersByTimeAsync(200);
    await settle(context.fixture);

    expect(groupLabels()).toEqual(['Actions', 'Go to', 'Manual']);
    const rows = rowTexts();
    expect(rows.at(-1)).toContain('Ask the assistant');
    expect(rows.at(-1)).toContain('clave');
    expect(rows.findIndex((text) => text.includes('Crear una clave-valor'))).toBeLessThan(
      rows.findIndex((text) => text.includes('Claves y valores')),
    );
    expect(rows.findIndex((text) => text.includes('Claves y valores'))).toBeLessThan(
      rows.findIndex((text) => text.includes('Crear clave')),
    );
  });

  it('renders a manual result as a title line and a separate excerpt line', async () => {
    const context = setup();
    await openPalette(context);

    await type(context, 'clave');
    await vi.advanceTimersByTimeAsync(200);
    await settle(context.fixture);

    const titles = [
      ...document.body.querySelectorAll('[data-testid="command-palette-manual-title"]'),
    ];
    const excerpts = [
      ...document.body.querySelectorAll('[data-testid="command-palette-manual-excerpt"]'),
    ];
    const index = titles.findIndex((element) => element.textContent?.trim() === 'Crear clave');
    expect(index).toBeGreaterThanOrEqual(0);
    expect(excerpts[index].textContent?.trim()).toBe('Create a key');
    expect(titles[index].parentElement).toBe(excerpts[index].parentElement);
  });

  it('hides a group with no result', async () => {
    const context = setup({ manualResults: () => of({ data: { manualSearch: [] } }) });
    await openPalette(context);

    await type(context, 'configuracion');
    await vi.advanceTimersByTimeAsync(200);
    await settle(context.fixture);

    expect(groupLabels()).toEqual(['Go to']);
    expect(rowTexts()).toEqual([expect.stringContaining('Configuración')]);
  });

  it('matches every word without accents or case', async () => {
    const context = setup();
    await openPalette(context);

    await type(context, 'CREAR clave');

    const actions = rowTexts().filter((text) => text.startsWith('Crear'));
    expect(actions).toEqual(['Crear una clave-valor']);
  });

  it('lists the screens of a group when the text names the group', async () => {
    const context = setup({ manualResults: () => of({ data: { manualSearch: [] } }) });
    await openPalette(context);

    await type(context, 'herramientas');

    expect(rowTexts()).toEqual([
      expect.stringContaining('Claves y valores'),
      expect.stringContaining('Configuración'),
    ]);
  });

  it('matches the words across the group and the screen titles', async () => {
    const context = setup({ manualResults: () => of({ data: { manualSearch: [] } }) });
    await openPalette(context);

    await type(context, 'ajustes configuracion');

    expect(rowTexts()).toEqual([expect.stringContaining('Configuración')]);
  });
});

describe('CommandPalette assistant row', () => {
  it('is absent while the text is blank', async () => {
    const context = setup({ assistant: 'on' });
    await openPalette(context);

    await type(context, '   ');

    expect(rowTexts().some((text) => text.includes('Ask the assistant'))).toBe(false);
  });

  it('is absent when no port is bound', async () => {
    const context = setup({ assistant: 'none' });
    await openPalette(context);

    await type(context, 'clave');

    expect(rowTexts().some((text) => text.includes('Ask the assistant'))).toBe(false);
  });

  it('is absent when the assistant is not available', async () => {
    const context = setup({ assistant: 'off' });
    await openPalette(context);

    await type(context, 'clave');

    expect(rowTexts().some((text) => text.includes('Ask the assistant'))).toBe(false);
  });

  it('appears when the availability turns on while the palette is open', async () => {
    const context = setup({ assistant: 'off' });
    await openPalette(context);
    await type(context, 'clave');

    (context.assistant.isAvailable as ReturnType<typeof signal<boolean>>).set(true);
    await settle(context.fixture);

    expect(rowTexts().at(-1)).toContain('Ask the assistant');
  });
});

describe('CommandPalette on this screen', () => {
  it('shows the chapter of the screen and its actions with an empty box', async () => {
    const context = setup({ url: '/tools/key-value' });
    await openPalette(context);

    expect(groupLabels()).toEqual(['On this screen']);
    expect(rowTexts()).toEqual(['Claves y valores', 'Crear una clave-valor']);
  });

  it('resolves a form address to the chapter of its screen', async () => {
    const context = setup({ url: '/iam/account/edit/42?tab=1' });
    await openPalette(context);

    expect(context.chapterForRoute).toHaveBeenCalledWith('/iam/account/edit/42?tab=1');
    expect(rowTexts()).toEqual(['Cuentas', 'Crear una cuenta']);
  });

  it('prefers the chapter with the longest matching route over a parent route', async () => {
    const context = setup({ url: '/iam/roles' });
    await openPalette(context);

    expect(rowTexts()).toEqual(['Acceso']);
  });

  it('is absent when the screen has no chapter', async () => {
    const context = setup({ url: '/hr/payroll' });
    await openPalette(context);

    expect(groupLabels()).toEqual([]);
  });

  it('is replaced while typing and shown again when the box is emptied', async () => {
    const context = setup({ url: '/tools/key-value' });
    await openPalette(context);

    await type(context, 'cuenta');
    expect(groupLabels()).not.toContain('On this screen');

    await type(context, '');
    expect(groupLabels()).toEqual(['On this screen']);
  });

  it('reads the address again every time it opens', async () => {
    const context = setup({ url: '/tools/key-value' });
    await openPalette(context);
    context.palette.close();
    await settle(context.fixture);

    context.router.url = '/iam/account';
    await openPalette(context);

    expect(rowTexts()[0]).toBe('Cuentas');
  });
});

describe('CommandPalette manual search', () => {
  it('sends the text without recording and without a route', async () => {
    const context = setup();
    await openPalette(context);

    await type(context, 'crear cuenta');
    await vi.advanceTimersByTimeAsync(200);

    expect(context.query).toHaveBeenCalledTimes(1);
    expect(context.query.mock.calls[0][0].variables).toEqual({
      lang: 'en',
      query: 'crear cuenta',
      isFailureLogged: false,
    });
  });

  it('debounces: nothing is sent before 200 ms and only the last text after', async () => {
    const context = setup();
    await openPalette(context);

    await type(context, 'cre');
    await vi.advanceTimersByTimeAsync(150);
    await type(context, 'crear');
    await vi.advanceTimersByTimeAsync(199);
    expect(context.query).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);

    expect(context.query).toHaveBeenCalledTimes(1);
    expect(context.query.mock.calls[0][0].variables.query).toBe('crear');
  });

  it('sends nothing for a blank text', async () => {
    const context = setup();
    await openPalette(context);

    await type(context, '    ');
    await vi.advanceTimersByTimeAsync(500);

    expect(context.query).not.toHaveBeenCalled();
  });

  it('keeps the results of the latest request when an older one answers later', async () => {
    const responses = new Map<string, Subject<unknown>>();
    const context = setup({
      manualResults: (query) => {
        const response = new Subject<unknown>();
        responses.set(query, response);
        return response;
      },
    });
    await openPalette(context);

    await type(context, 'cuenta');
    await vi.advanceTimersByTimeAsync(200);
    await type(context, 'cuentas');
    await vi.advanceTimersByTimeAsync(200);

    responses.get('cuentas')!.next({ data: { manualSearch: [CLAVE_RESULT] } });
    responses.get('cuenta')!.next({ data: { manualSearch: [MANUAL_RESULT] } });
    await settle(context.fixture);

    expect(rowTexts().some((text) => text.includes('Create a key'))).toBe(true);
    expect(rowTexts().some((text) => text.includes('Create an account'))).toBe(false);
  });

  it('shows no manual row of the previous text while the new text is pending', async () => {
    const responses = new Map<string, Subject<unknown>>();
    const context = setup({
      manualResults: (query) => {
        const response = new Subject<unknown>();
        responses.set(query, response);
        return response;
      },
    });
    await openPalette(context);

    await type(context, 'cuenta');
    await vi.advanceTimersByTimeAsync(200);
    responses.get('cuenta')!.next({ data: { manualSearch: [MANUAL_RESULT] } });
    await settle(context.fixture);
    expect(rowTexts().some((text) => text.includes('Create an account'))).toBe(true);

    await type(context, 'cuentas');
    expect(rowTexts().some((text) => text.includes('Create an account'))).toBe(false);
    await vi.advanceTimersByTimeAsync(200);
    await settle(context.fixture);

    expect(rowTexts().some((text) => text.includes('Create an account'))).toBe(false);
  });

  it('shows no manual row of the previous opening when typing within the debounce', async () => {
    const context = setup();
    await openPalette(context);
    await type(context, 'cuenta');
    await vi.advanceTimersByTimeAsync(200);
    await settle(context.fixture);
    expect(rowTexts().some((text) => text.includes('Create an account'))).toBe(true);

    context.palette.close();
    await settle(context.fixture);
    await openPalette(context);
    await type(context, 'cuentas');

    expect(rowTexts().some((text) => text.includes('Create an account'))).toBe(false);
  });

  it('shows no manual group when the request fails', async () => {
    const context = setup({
      manualResults: () => of({ error: new Error('boom'), data: undefined }),
    });
    await openPalette(context);

    await type(context, 'cuenta');
    await vi.advanceTimersByTimeAsync(200);
    await settle(context.fixture);

    expect(groupLabels()).not.toContain('Manual');
  });
});

describe('CommandPalette choosing a row', () => {
  it('runs an action without a tour and closes the palette', async () => {
    const context = setup();
    await openPalette(context);
    await type(context, 'clave');

    row('Crear una clave-valor').click();

    expect(context.runner.run).toHaveBeenCalledTimes(1);
    expect(context.runner.run).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'create-key-value',
        route: '/tools/key-value',
        kind: 'create',
      }),
    );
    expect(context.runner.run.mock.calls[0][1]).toBeUndefined();
    expect(context.palette.isOpen()).toBe(false);
  });

  it('navigates to a Go to entry and closes the palette', async () => {
    const context = setup();
    await openPalette(context);
    await type(context, 'configuracion');

    row('Configuración').click();

    expect(context.router.navigateByUrl).toHaveBeenCalledWith('/tools/settings');
    expect(context.palette.isOpen()).toBe(false);
  });

  it('opens the help panel at the section of a manual result', async () => {
    const context = setup();
    await openPalette(context);
    await type(context, 'cuenta');
    await vi.advanceTimersByTimeAsync(200);
    await settle(context.fixture);

    row('Create an account').click();

    expect(context.manualHelp.openHelp).toHaveBeenCalledWith('iam.account', 'iam.account--create');
    expect(context.palette.isOpen()).toBe(false);
  });

  it('opens the help panel at the chapter of On this screen', async () => {
    const context = setup({ url: '/iam/account' });
    await openPalette(context);

    row('Cuentas').click();

    expect(context.manualHelp.openHelp).toHaveBeenCalledWith('iam.account');
    expect(context.palette.isOpen()).toBe(false);
  });

  it('runs an action of On this screen without a tour', async () => {
    const context = setup({ url: '/tools/key-value' });
    await openPalette(context);

    row('Crear una clave-valor').click();

    expect(context.runner.run).toHaveBeenCalledTimes(1);
    expect(context.runner.run.mock.calls[0][1]).toBeUndefined();
  });

  it('sends the text to the assistant from its row', async () => {
    const context = setup({ assistant: 'on' });
    await openPalette(context);
    await type(context, 'cómo creo una clave');

    row('Ask the assistant').click();

    expect(context.assistant.ask).toHaveBeenCalledWith('cómo creo una clave');
    expect(context.palette.isOpen()).toBe(false);
  });
});

describe('CommandPalette manual group', () => {
  async function searchManual(results: typeof FIVE_RESULTS) {
    const context = setup({ manualResults: () => of({ data: { manualSearch: results } }) });
    await openPalette(context);
    // Matches no action and no screen, so only the Manual group remains.
    await type(context, 'zzz');
    await vi.advanceTimersByTimeAsync(200);
    await settle(context.fixture);
    return context;
  }

  const shownResults = () =>
    [...document.body.querySelectorAll('[data-testid="command-palette-manual-title"]')].map(
      (element) => element.textContent?.trim(),
    );

  it('shows the first three results, then Show more and Go to the manual', async () => {
    await searchManual(FIVE_RESULTS);

    expect(shownResults()).toEqual(['Result 1', 'Result 2', 'Result 3']);
    expect(rowTexts().slice(-2)).toEqual(['Show more', 'Go to the manual']);
  });

  it('shows no Show more when three results or fewer arrive', async () => {
    await searchManual(FIVE_RESULTS.slice(0, 3));

    expect(shownResults()).toHaveLength(3);
    expect(rowTexts().at(-1)).toBe('Go to the manual');
    expect(rowTexts()).not.toContain('Show more');
  });

  it('shows the rest with Show more, keeps the palette open and highlights the fourth', async () => {
    const context = await searchManual(FIVE_RESULTS);

    row('Show more').click();
    await settle(context.fixture);

    expect(context.palette.isOpen()).toBe(true);
    expect(shownResults()).toHaveLength(5);
    expect(rowTexts()).not.toContain('Show more');
    expect(row('Result 4').getAttribute('data-selected')).toBe('true');
  });

  it('collapses the group again when the text changes', async () => {
    const context = await searchManual(FIVE_RESULTS);
    row('Show more').click();
    await settle(context.fixture);

    await type(context, 'zzzz');
    await vi.advanceTimersByTimeAsync(200);
    await settle(context.fixture);

    expect(shownResults()).toHaveLength(3);
  });

  it('opens the manual page with Go to the manual', async () => {
    const context = await searchManual(FIVE_RESULTS);

    row('Go to the manual').click();

    expect(context.palette.isOpen()).toBe(false);
    expect(context.router.navigateByUrl).toHaveBeenCalledWith('/manual');
  });

  it('reaches Show more and Go to the manual with the arrow keys', async () => {
    const context = await searchManual(FIVE_RESULTS);
    const input = searchInput();

    for (let step = 0; step < 4; step++) {
      input.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowDown', keyCode: 40, bubbles: true }),
      );
    }
    await settle(context.fixture);
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await settle(context.fixture);

    expect(context.router.navigateByUrl).toHaveBeenCalledWith('/manual');
  });
});

describe('CommandPalette keyboard', () => {
  function pressKey(target: Element, key: string): void {
    // The CDK key manager reads `keyCode`, which jsdom does not derive from `key`.
    const keyCode = key === 'ArrowDown' ? 40 : 0;
    target.dispatchEvent(
      new KeyboardEvent('keydown', { key, keyCode, bubbles: true, cancelable: true }),
    );
  }

  it('chooses the first row with Enter after the rows were replaced', async () => {
    const context = setup({ url: '/tools/key-value' });
    await openPalette(context);
    await type(context, 'cuenta');

    pressKey(searchInput(), 'Enter');

    expect(context.runner.run).toHaveBeenCalledTimes(1);
    expect(context.runner.run).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'create-account' }),
    );
  });

  it('keeps the highlighted row when the manual results arrive afterwards', async () => {
    const context = setup({ url: '/tools/key-value' });
    await openPalette(context);
    await type(context, 'clave');
    // Rows before the answer: the action, then the Go to entry.
    pressKey(searchInput(), 'ArrowDown');
    await settle(context.fixture);

    await vi.advanceTimersByTimeAsync(200);
    await settle(context.fixture);
    expect(rowTexts().some((text) => text.includes('Crear clave'))).toBe(true);
    pressKey(searchInput(), 'Enter');

    expect(context.router.navigateByUrl).toHaveBeenCalledWith('/tools/key-value');
    expect(context.runner.run).not.toHaveBeenCalled();
  });

  it('goes back to the first row when the text changes', async () => {
    const context = setup({ url: '/tools/key-value' });
    await openPalette(context);
    await type(context, 'clave');
    pressKey(searchInput(), 'ArrowDown');
    await settle(context.fixture);

    await type(context, 'cuenta');
    pressKey(searchInput(), 'Enter');

    expect(context.runner.run).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'create-account' }),
    );
  });

  it('closes the palette with Escape', async () => {
    const context = setup();
    await openPalette(context);
    expect(context.palette.isOpen()).toBe(true);

    pressKey(searchInput(), 'Escape');
    await settle(context.fixture);

    expect(context.palette.isOpen()).toBe(false);
  });
});

describe('CommandPalette shortcut', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  function press(init: KeyboardEventInit): KeyboardEvent {
    const event = new KeyboardEvent('keydown', { key: 'k', cancelable: true, ...init });
    document.dispatchEvent(event);
    return event;
  }

  it('toggles with Cmd+K on macOS and prevents the browser default', async () => {
    vi.stubGlobal('navigator', { platform: 'MacIntel' });
    const context = setup();
    await settle(context.fixture);

    const opening = press({ metaKey: true });
    expect(context.palette.isOpen()).toBe(true);
    expect(opening.defaultPrevented).toBe(true);

    press({ metaKey: true });
    expect(context.palette.isOpen()).toBe(false);
  });

  it('ignores Ctrl+K on macOS', async () => {
    vi.stubGlobal('navigator', { platform: 'MacIntel' });
    const context = setup();
    await settle(context.fixture);

    const event = press({ ctrlKey: true });

    expect(context.palette.isOpen()).toBe(false);
    expect(event.defaultPrevented).toBe(false);
  });

  it('toggles with Ctrl+K elsewhere and ignores Cmd+K', async () => {
    vi.stubGlobal('navigator', { platform: 'Win32' });
    const context = setup();
    await settle(context.fixture);

    press({ metaKey: true });
    expect(context.palette.isOpen()).toBe(false);

    const event = press({ ctrlKey: true });
    expect(context.palette.isOpen()).toBe(true);
    expect(event.defaultPrevented).toBe(true);
  });

  it('ignores K without a modifier', async () => {
    const context = setup();
    await settle(context.fixture);

    press({});

    expect(context.palette.isOpen()).toBe(false);
  });

  it('focuses the search box when it opens', async () => {
    vi.stubGlobal('navigator', { platform: 'Win32' });
    // jsdom has no layout, so no element counts as visible and the dialog's focus trap would find
    // nothing tabbable.
    vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue([
      {},
    ] as unknown as DOMRectList);
    const context = setup();
    await settle(context.fixture);

    press({ ctrlKey: true });
    await settle(context.fixture);
    await new Promise((resolve) => setTimeout(resolve));

    expect(document.activeElement).toBe(searchInput());
  });
});

describe('CommandPalette position', () => {
  const pane = () => document.body.querySelector<HTMLElement>('.cdk-overlay-pane');

  it('anchors its top edge instead of centring vertically, and keeps it while typing', async () => {
    const context = setup();
    await openPalette(context);

    expect(pane()?.parentElement?.style.alignItems).toBe('flex-start');
    expect(pane()?.parentElement?.style.justifyContent).toBe('center');
    expect(pane()?.style.marginTop).toBe('15vh');

    await type(context, 'clave');

    expect(pane()?.parentElement?.style.alignItems).toBe('flex-start');
    expect(pane()?.style.marginTop).toBe('15vh');
  });
});
