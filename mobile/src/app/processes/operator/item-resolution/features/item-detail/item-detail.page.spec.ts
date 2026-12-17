import { ApplicationInitStatus } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideLang } from '@aurora/modules/lang';
import { provideIonicAngular } from '@ionic/angular';
import { ItemResolutionApi } from '../../data-access/item-resolution.api';
import { InMemoryItemResolutionApi } from '../../data-access/testing/in-memory-item-resolution.api';
import { ItemDetailPage } from './item-detail.page';

describe('ItemDetailPage', () => {
  async function open(api: InMemoryItemResolutionApi, url = '/items/a') {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'items/:id', component: ItemDetailPage }]),
        provideIonicAngular({ mode: 'md' }),
        ...provideLang(),
        { provide: ItemResolutionApi, useValue: api },
      ],
    });
    await TestBed.inject(ApplicationInitStatus).donePromise;
    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl(url, ItemDetailPage);
    const host = harness.routeNativeElement as HTMLElement;
    const settle = async (): Promise<void> => {
      await new Promise((resolve) => setTimeout(resolve));
      await harness.fixture.whenStable();
      harness.detectChanges();
    };
    host.dispatchEvent(new CustomEvent('ionViewWillEnter'));
    await settle();
    const has = (testId: string): boolean =>
      host.querySelector(`[data-testid="${testId}"]`) !== null;
    const text = (testId: string): string | undefined =>
      host.querySelector(`[data-testid="${testId}"]`)?.textContent?.trim();
    return { harness, page, host, settle, has, text };
  }

  const apiWith = () =>
    new InMemoryItemResolutionApi([
      { id: 'a', code: 'ITEM-A', channel: 'WEB' },
      { id: 'b', code: 'ITEM-B', channel: null },
    ]);

  it('shows the item and offers to resolve it', async () => {
    const { text, has } = await open(apiWith());

    expect(text('item-code')).toBe('ITEM-A');
    expect(text('item-channel')).toBe('WEB');
    expect(has('resolve')).toBe(true);
  });

  it('opens the form of the item it shows', async () => {
    const { host } = await open(apiWith());
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);

    (host.querySelector('[data-testid="resolve"]') as HTMLElement).click();

    expect(navigate).toHaveBeenCalledWith('/operator/item-resolution/a/resolve');
  });

  it('says so, and does not offer the action, when the item is no longer in ERROR', async () => {
    const api = apiWith();
    api.records.set('a', { ...api.records.get('a')!, inError: false });

    const { has } = await open(api);

    expect(has('not-in-error')).toBe(true);
    expect(has('resolve')).toBe(false);
  });

  it('says so when the item does not exist', async () => {
    const { has } = await open(apiWith(), '/items/zzz');

    expect(has('missing')).toBe(true);
    expect(has('resolve')).toBe(false);
  });

  it('shows an error with a retry when the item cannot be read', async () => {
    const api = apiWith();
    api.readFailure = new Error('offline');
    const { has, host, settle } = await open(api);
    expect(has('record-error')).toBe(true);
    expect(has('item-code')).toBe(false);

    api.readFailure = null;
    (host.querySelector('[data-testid="retry"]') as HTMLElement).click();
    await settle();

    expect(has('record-error')).toBe(false);
    expect(has('item-code')).toBe(true);
  });

  it('shows only the data of the second record when the same page is shown for it', async () => {
    const api = apiWith();
    const { harness, host, settle, text, has } = await open(api);
    expect(text('item-code')).toBe('ITEM-A');

    let release: () => void = () => undefined;
    api.gate = new Promise<void>((resolve) => (release = resolve));
    await harness.navigateByUrl('/items/b', ItemDetailPage);
    harness.detectChanges();

    // While the second record is read, nothing of the first one is on screen
    expect(host.textContent).not.toContain('ITEM-A');
    expect(has('item-code')).toBe(false);

    release();
    await settle();

    expect(text('item-code')).toBe('ITEM-B');
    expect(has('item-channel')).toBe(false);
  });

  it('shows the current state of the item when the user comes back to it', async () => {
    const api = apiWith();
    const { host, settle, has } = await open(api);
    expect(has('resolve')).toBe(true);
    api.records.set('a', { ...api.records.get('a')!, inError: false });

    host.dispatchEvent(new CustomEvent('ionViewWillEnter'));
    await settle();

    expect(has('resolve')).toBe(false);
    expect(has('not-in-error')).toBe(true);
  });
});
