import { ApplicationInitStatus } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AuthenticationService } from '@aurora/modules/authentication';
import { provideLang } from '@aurora/modules/lang';
import { IonContent, provideIonicAngular } from '@ionic/angular';
import { ItemResolutionApi } from '../../data-access/item-resolution.api';
import { InMemoryItemResolutionApi } from '../../data-access/testing/in-memory-item-resolution.api';
import { ItemListPage, PAGE_SIZE } from './item-list.page';

const items = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    id: `id-${index}`,
    code: `ITEM-${index}`,
    channel: index % 2 === 0 ? 'WEB' : null,
  }));

const ROW_HEIGHT = 50;

describe('ItemListPage', () => {
  /** jsdom has no layout: the content reports a height of `ROW_HEIGHT` per rendered row. */
  let viewportHeight = 10 * ROW_HEIGHT;

  beforeEach(() => {
    viewportHeight = 10 * ROW_HEIGHT;
    vi.spyOn(IonContent.prototype, 'getScrollElement').mockImplementation(function (
      this: IonContent,
    ) {
      const host = (this as unknown as { el: HTMLElement }).el;
      const rows = host.querySelectorAll('[data-testid="item-row"]').length;
      return Promise.resolve({
        scrollHeight: rows * ROW_HEIGHT,
        clientHeight: viewportHeight,
      } as HTMLElement);
    });
  });

  async function render(api: InMemoryItemResolutionApi, options: { waitForData?: boolean } = {}) {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideIonicAngular({ mode: 'md' }),
        ...provideLang(),
        { provide: ItemResolutionApi, useValue: api },
        { provide: AuthenticationService, useValue: { signOut: async () => undefined } },
      ],
    });
    await TestBed.inject(ApplicationInitStatus).donePromise;
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const fixture = TestBed.createComponent(ItemListPage);
    const host = fixture.nativeElement as HTMLElement;
    const settle = async (): Promise<void> => {
      await fixture.whenStable();
      fixture.detectChanges();
    };
    fixture.detectChanges();
    // Ionic fires it when the page is shown, the first time included
    host.dispatchEvent(new CustomEvent('ionViewWillEnter'));
    if (options.waitForData !== false) await settle();
    const rows = (): string[] =>
      [...host.querySelectorAll('[data-testid="item-row"]')].map((row) =>
        row.getAttribute('data-item'),
      ) as string[];
    const has = (testId: string): boolean =>
      host.querySelector(`[data-testid="${testId}"]`) !== null;
    return { fixture, host, settle, navigate, rows, has };
  }

  it('shows a loading state while the first page is read', async () => {
    const api = new InMemoryItemResolutionApi(items(2));
    let release: () => void = () => undefined;
    api.gate = new Promise<void>((resolve) => (release = resolve));

    const { has, settle } = await render(api, { waitForData: false });

    expect(has('loading')).toBe(true);
    expect(has('item-row')).toBe(false);
    release();
    await settle();
    expect(has('loading')).toBe(false);
  });

  it('lists the items in ERROR', async () => {
    const { rows } = await render(new InMemoryItemResolutionApi(items(3)));

    expect(rows()).toEqual(['id-0', 'id-1', 'id-2']);
  });

  it('says there is nothing to resolve when the list is empty', async () => {
    const { has } = await render(new InMemoryItemResolutionApi([]));

    expect(has('empty')).toBe(true);
    expect(has('item-row')).toBe(false);
  });

  it('shows an error with a retry when the list cannot be read, and recovers', async () => {
    const api = new InMemoryItemResolutionApi(items(2));
    api.readFailure = new Error('offline');
    const { has, host, settle, rows } = await render(api);

    expect(has('list-error')).toBe(true);
    expect(has('empty')).toBe(false);

    api.readFailure = null;
    (host.querySelector('[data-testid="retry"]') as HTMLElement).click();
    await settle();

    expect(has('list-error')).toBe(false);
    expect(rows()).toHaveLength(2);
  });

  it('opens the detail of the item that is tapped', async () => {
    const { host, navigate } = await render(new InMemoryItemResolutionApi(items(2)));

    (host.querySelector('[data-item="id-1"]') as HTMLElement).click();

    expect(navigate).toHaveBeenCalledWith('/operator/item-resolution/id-1');
  });

  it('reads the list again on pull to refresh, and completes the gesture', async () => {
    const api = new InMemoryItemResolutionApi(items(2));
    const { host, settle, rows } = await render(api);
    api.records.set('id-0', { ...api.records.get('id-0')!, inError: false });
    const complete = vi.fn();

    host
      .querySelector('ion-refresher')!
      .dispatchEvent(new CustomEvent('ionRefresh', { detail: { complete } }));
    await settle();

    expect(rows()).toEqual(['id-1']);
    expect(complete).toHaveBeenCalledTimes(1);
  });

  it('completes the pull to refresh even when the read fails', async () => {
    const api = new InMemoryItemResolutionApi(items(2));
    const { host, settle } = await render(api);
    api.readFailure = new Error('offline');
    const complete = vi.fn();

    host
      .querySelector('ion-refresher')!
      .dispatchEvent(new CustomEvent('ionRefresh', { detail: { complete } }));
    await settle();

    expect(complete).toHaveBeenCalledTimes(1);
  });

  it('loads the list by pages and asks for the next one when the user reaches the end', async () => {
    const api = new InMemoryItemResolutionApi(items(PAGE_SIZE + 5));
    const { host, settle, rows } = await render(api);
    expect(rows()).toHaveLength(PAGE_SIZE);
    expect(api.listCalls).toEqual([{ after: null, limit: PAGE_SIZE }]);

    const infinite = host.querySelector('ion-infinite-scroll') as HTMLElement;
    const complete = vi.fn();
    Object.assign(infinite, { complete });
    infinite.dispatchEvent(new CustomEvent('ionInfinite'));
    await settle();

    // Continues after the last row seen, not from a count of rows
    expect(api.listCalls[1]).toEqual({
      after: api.records.get(`id-${PAGE_SIZE - 1}`)!.rowId,
      limit: PAGE_SIZE,
    });
    expect(rows()).toHaveLength(PAGE_SIZE + 5);
    expect(complete).toHaveBeenCalledTimes(1);
  });

  it('does not skip items when others are resolved between two pages', async () => {
    const api = new InMemoryItemResolutionApi(items(PAGE_SIZE * 2 + 5));
    const { host, settle, rows } = await render(api);
    for (const index of [0, 1, 2, 3, 4]) {
      api.records.set(`id-${index}`, { ...api.records.get(`id-${index}`)!, inError: false });
    }

    const infinite = host.querySelector('ion-infinite-scroll') as HTMLElement;
    Object.assign(infinite, { complete: vi.fn() });
    infinite.dispatchEvent(new CustomEvent('ionInfinite'));
    await settle();

    expect(rows()).toEqual(Array.from({ length: PAGE_SIZE * 2 }, (_, index) => `id-${index}`));
  });

  it('keeps asking for pages after the last row while there are more, and no more after', async () => {
    const api = new InMemoryItemResolutionApi(items(PAGE_SIZE * 2));
    const { host, settle } = await render(api);
    const infinite = host.querySelector('ion-infinite-scroll') as HTMLElement & {
      disabled: boolean;
    };
    expect(infinite.disabled).toBe(false);

    Object.assign(infinite, { complete: vi.fn() });
    infinite.dispatchEvent(new CustomEvent('ionInfinite'));
    await settle();

    expect(infinite.disabled).toBe(true);
  });

  it('reads as many rows as the user had loaded when the page is shown again', async () => {
    const api = new InMemoryItemResolutionApi(items(PAGE_SIZE * 2 + 5));
    const { host, settle, rows } = await render(api);
    const infinite = host.querySelector('ion-infinite-scroll') as HTMLElement;
    Object.assign(infinite, { complete: vi.fn() });
    infinite.dispatchEvent(new CustomEvent('ionInfinite'));
    await settle();
    expect(rows()).toHaveLength(PAGE_SIZE * 2);

    host.dispatchEvent(new CustomEvent('ionViewWillEnter'));
    await settle();

    expect(api.listCalls.at(-1)).toEqual({ after: null, limit: PAGE_SIZE * 2 });
    expect(rows()).toHaveLength(PAGE_SIZE * 2);
  });

  it('keeps loading until the content overflows a tall screen', async () => {
    viewportHeight = 30 * ROW_HEIGHT;
    const api = new InMemoryItemResolutionApi(items(PAGE_SIZE * 4));

    const { rows } = await render(api);

    // 20 rows do not fill 30 rows of height; 40 do, and the rest waits for the scroll
    expect(rows()).toHaveLength(PAGE_SIZE * 2);
    expect(api.listCalls).toHaveLength(2);
  });

  it('stops filling the screen when everything is loaded', async () => {
    viewportHeight = 100 * ROW_HEIGHT;
    const api = new InMemoryItemResolutionApi(items(PAGE_SIZE + 5));

    const { rows } = await render(api);

    expect(rows()).toHaveLength(PAGE_SIZE + 5);
    expect(api.listCalls).toHaveLength(2);
  });

  it('stops asking for pages when every item is listed', async () => {
    const { host } = await render(new InMemoryItemResolutionApi(items(3)));

    const infinite = host.querySelector('ion-infinite-scroll') as HTMLElement & {
      disabled: boolean;
    };
    expect(infinite.disabled).toBe(true);
  });

  it('shows the new state of the list when the user comes back to it', async () => {
    const api = new InMemoryItemResolutionApi(items(3));
    const { host, settle, rows } = await render(api);
    api.records.set('id-1', { ...api.records.get('id-1')!, inError: false });

    host.dispatchEvent(new CustomEvent('ionViewWillEnter'));
    await settle();

    expect(rows()).toEqual(['id-0', 'id-2']);
  });

  it('keeps the list it shows when a refresh on return fails', async () => {
    const api = new InMemoryItemResolutionApi(items(2));
    const { host, settle, rows, has } = await render(api);
    api.readFailure = new Error('offline');

    host.dispatchEvent(new CustomEvent('ionViewWillEnter'));
    await settle();

    expect(rows()).toHaveLength(2);
    expect(has('list-error')).toBe(false);
  });
});
