import { ApplicationInitStatus } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideLang } from '@aurora/modules/lang';
import { PhotoService } from '@aurora/modules/photo';
import {
  AlertController,
  IonRouterOutlet,
  NavController,
  provideIonicAngular,
  ToastController,
} from '@ionic/angular';
import { ItemResolutionApi, ResolveOutcome } from '../../data-access/item-resolution.api';
import { InMemoryItemResolutionApi } from '../../data-access/testing/in-memory-item-resolution.api';
import { ItemResolvePage } from './item-resolve.page';

const PHOTO = new File(['jpeg'], 'photo.jpg', { type: 'image/jpeg' });

describe('ItemResolvePage', () => {
  const navigateBack = vi.fn(async () => true);
  const toastCreate = vi.fn(async (_options: { message: string }) => ({
    present: async () => undefined,
  }));
  const alertOptions: Array<{ header: string; message: string }> = [];
  let alertRole = 'confirm';
  const choose = vi.fn(async () => ({ kind: 'photo' as const, file: PHOTO }));

  const apiWith = () =>
    new InMemoryItemResolutionApi([
      { id: 'a', code: 'ITEM-A', channel: 'WEB' },
      { id: 'b', code: 'ITEM-B' },
    ]);

  async function open(api: InMemoryItemResolutionApi, url = '/items/a/resolve') {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'items/:id/resolve', component: ItemResolvePage }]),
        provideIonicAngular({ mode: 'md' }),
        ...provideLang(),
        { provide: ItemResolutionApi, useValue: api },
        { provide: PhotoService, useValue: { take: choose, choose } },
        { provide: NavController, useValue: { navigateBack } },
        { provide: ToastController, useValue: { create: toastCreate } },
        {
          provide: AlertController,
          useValue: {
            create: async (options: { header: string; message: string }) => {
              alertOptions.push(options);
              return {
                present: async () => undefined,
                onDidDismiss: async () => ({ role: alertRole }),
              };
            },
          },
        },
        { provide: IonRouterOutlet, useValue: { swipeGesture: true } },
      ],
    });
    await TestBed.inject(ApplicationInitStatus).donePromise;
    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl(url, ItemResolvePage);
    const host = harness.routeNativeElement as HTMLElement;
    const settle = async (): Promise<void> => {
      await new Promise((resolve) => setTimeout(resolve));
      await harness.fixture.whenStable();
      harness.detectChanges();
    };
    host.dispatchEvent(new CustomEvent('ionViewWillEnter'));
    await settle();

    const el = (testId: string): HTMLElement | null =>
      host.querySelector(`[data-testid="${testId}"]`);
    const has = (testId: string): boolean => el(testId) !== null;
    const click = async (testId: string): Promise<void> => {
      el(testId)!.click();
      await settle();
    };
    const type = async (text: string): Promise<void> => {
      const input = host.querySelector('ion-input') as HTMLIonInputElement;
      input.value = text;
      input.dispatchEvent(new CustomEvent('ionInput'));
      await settle();
    };
    const submit = async (): Promise<void> => {
      host.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
      await settle();
    };
    const fill = async (quantity = '3'): Promise<void> => {
      await type(quantity);
      await click('photo-choose');
    };
    return { harness, page, host, api, settle, el, has, click, type, submit, fill };
  }

  beforeEach(() => {
    navigateBack.mockClear();
    toastCreate.mockClear();
    choose.mockClear();
    alertOptions.length = 0;
    alertRole = 'confirm';
  });

  describe('the form', () => {
    it('shows the item it resolves, and an empty form', async () => {
      const { el, has, page } = await open(apiWith());

      expect(el('item-code')?.textContent).toContain('ITEM-A');
      expect(has('quantity-error')).toBe(false);
      expect(has('photo-error')).toBe(false);
      expect(page.hasUnsavedChanges()).toBe(false);
    });

    it('marks the missing quantity and sends nothing', async () => {
      const { api, el, has, click } = await open(apiWith());
      await click('photo-choose');

      await click('submit');

      expect(el('quantity-error')?.getAttribute('data-error')).toBe('required');
      expect(has('photo-error')).toBe(false);
      expect(api.resolveCalls).toEqual([]);
      expect(alertOptions).toEqual([]);
    });

    it('marks the missing photo and sends nothing', async () => {
      const { api, el, has, type, click } = await open(apiWith());
      await type('3');

      await click('submit');

      expect(el('photo-error')).not.toBeNull();
      expect(has('quantity-error')).toBe(false);
      expect(api.resolveCalls).toEqual([]);
    });

    it('marks both when both are missing', async () => {
      const { api, has, click } = await open(apiWith());

      await click('submit');

      expect(has('quantity-error')).toBe(true);
      expect(has('photo-error')).toBe(true);
      expect(api.resolveCalls).toEqual([]);
    });

    it.each([
      ['0', 'min'],
      ['1.5', 'integer'],
      ['-2', 'integer'],
      ['2147483648', 'max'],
    ])('rejects the quantity %j before sending it', async (quantity, kind) => {
      const { api, el, click, fill } = await open(apiWith());
      await fill(quantity);

      await click('submit');

      expect(el('quantity-error')?.getAttribute('data-error')).toBe(kind);
      expect(api.resolveCalls).toEqual([]);
    });

    it('says there is something to discard as soon as a field has a value', async () => {
      const first = await open(apiWith());
      await first.type('3');
      expect(first.page.hasUnsavedChanges()).toBe(true);
    });

    it('counts a photo alone as something to discard', async () => {
      const { page, click } = await open(apiWith());

      await click('photo-choose');

      expect(page.hasUnsavedChanges()).toBe(true);
    });
  });

  describe('the confirmation', () => {
    it('asks before sending, naming the item and the quantity', async () => {
      const { fill, click } = await open(apiWith());
      await fill('7');

      await click('submit');

      expect(alertOptions).toHaveLength(1);
      expect(alertOptions[0].message).toContain('ITEM-A');
      expect(alertOptions[0].message).toContain('7');
    });

    it('sends nothing, and keeps the data, when the user cancels', async () => {
      alertRole = 'cancel';
      const { api, page, fill, click } = await open(apiWith());
      await fill('7');

      await click('submit');

      expect(api.resolveCalls).toEqual([]);
      expect(page.hasUnsavedChanges()).toBe(true);
    });
  });

  describe('resolving', () => {
    it('sends the identifier, the quantity as a number and the photo', async () => {
      const { api, fill, click } = await open(apiWith());
      await fill('7');

      await click('submit');

      expect(api.resolveCalls).toEqual([{ id: 'a', quantity: 7, photo: PHOTO }]);
    });

    it('tells the user, goes back to the list, and has nothing left to discard', async () => {
      const { page, fill, click } = await open(apiWith());
      await fill('7');

      await click('submit');

      expect(toastCreate).toHaveBeenCalledWith(expect.objectContaining({ color: 'success' }));
      expect(navigateBack).toHaveBeenCalledWith('/operator/item-resolution');
      expect(page.hasUnsavedChanges()).toBe(false);
    });

    it('sends one request when the button is pressed twice', async () => {
      const api = apiWith();
      let finish: (outcome: ResolveOutcome) => void = () => undefined;
      api.nextResolve = new Promise<ResolveOutcome>((resolve) => (finish = resolve));
      const { fill, el, settle } = await open(api);
      await fill('7');

      el('submit')!.click();
      el('submit')!.click();
      await settle();

      // The second tap must not release the button while the first request is still in flight
      expect((el('submit') as HTMLIonButtonElement).disabled).toBe(true);
      finish({ kind: 'resolved' });
      await settle();

      expect(api.resolveCalls).toHaveLength(1);
      expect(alertOptions).toHaveLength(1);
    });

    it('sends one request when Retry is pressed twice', async () => {
      const api = apiWith();
      api.nextResolve = { kind: 'offline' };
      const { fill, click, el, settle } = await open(api);
      await fill('7');
      await click('submit');
      let finish: (outcome: ResolveOutcome) => void = () => undefined;
      api.nextResolve = new Promise<ResolveOutcome>((resolve) => (finish = resolve));

      el('retry')!.click();
      el('retry')!.click();
      await settle();
      finish({ kind: 'resolved' });
      await settle();

      expect(api.resolveCalls).toHaveLength(2);
    });

    describe('while the request is in flight', () => {
      async function inFlight() {
        const api = apiWith();
        let finish: (outcome: ResolveOutcome) => void = () => undefined;
        api.nextResolve = new Promise<ResolveOutcome>((resolve) => (finish = resolve));
        const page = await open(api);
        await page.fill('7');
        page.el('submit')!.click();
        await page.settle();
        return { ...page, finish };
      }

      it('locks the quantity and the photo, and shows that it is working', async () => {
        const { host, el, has, finish, settle } = await inFlight();

        expect((host.querySelector('ion-input') as HTMLIonInputElement).disabled).toBe(true);
        expect((el('photo-choose') as HTMLIonButtonElement).disabled).toBe(true);
        expect((el('photo-remove') as HTMLIonButtonElement).disabled).toBe(true);
        expect(has('sending')).toBe(true);

        finish({ kind: 'rejected', message: 'No.' });
        await settle();

        expect((host.querySelector('ion-input') as HTMLIonInputElement).disabled).toBe(false);
        expect((el('photo-choose') as HTMLIonButtonElement).disabled).toBe(false);
        expect(has('sending')).toBe(false);
      });
    });

    describe('the notices', () => {
      it.each([
        ['rejected', { kind: 'rejected', message: 'No.' } as ResolveOutcome],
        ['offline', { kind: 'offline' } as ResolveOutcome],
      ])('shows the %s one with an icon and its text, not as plain text', async (id, outcome) => {
        const api = apiWith();
        api.nextResolve = outcome;
        const { fill, click, el } = await open(api);
        await fill('7');

        await click('submit');

        const notice = el(id)!;
        expect(notice.querySelector('ion-icon')).not.toBeNull();
        expect(notice.textContent?.trim().length).toBeGreaterThan(0);
        expect(notice.getAttribute('role')).toBe('alert');
      });

      it('shows the one for an item that is no longer in ERROR with an icon too', async () => {
        const api = apiWith();
        api.records.set('a', { ...api.records.get('a')!, inError: false });

        const { el } = await open(api);

        expect(el('not-in-error')!.querySelector('ion-icon')).not.toBeNull();
      });
    });

    describe('when the server refuses', () => {
      const refusal: ResolveOutcome = {
        kind: 'rejected',
        message: 'The transition is not allowed.',
      };

      it('shows the explanation of the server and keeps the data', async () => {
        const api = apiWith();
        api.nextResolve = refusal;
        const { page, el, fill, click, host } = await open(api);
        await fill('7');

        await click('submit');

        expect(el('rejected')?.textContent).toContain('The transition is not allowed.');
        expect(page.hasUnsavedChanges()).toBe(true);
        expect((host.querySelector('ion-input') as HTMLIonInputElement).value).toBe('7');
        expect(el('photo-preview')).not.toBeNull();
        expect(navigateBack).not.toHaveBeenCalled();
      });

      it('reads the record again, and the user can try again', async () => {
        const api = apiWith();
        api.nextResolve = refusal;
        const { fill, click, has } = await open(api);
        await fill('7');
        const readsBefore = api.findCalls.length;

        await click('submit');

        expect(api.findCalls.length).toBeGreaterThan(readsBefore);
        expect(has('submit')).toBe(true);

        api.nextResolve = null;
        await click('submit');
        expect(api.resolveCalls).toHaveLength(2);
        expect(navigateBack).toHaveBeenCalled();
      });

      it('says the item is no longer in ERROR, and stops offering the action, when someone else resolved it', async () => {
        const api = apiWith();
        api.nextResolve = refusal;
        const { page, fill, click, has } = await open(api);
        await fill('7');
        // The refusal comes from the server, and the record it reads next is already READY
        api.records.set('a', { ...api.records.get('a')!, inError: false });

        await click('submit');

        expect(has('not-in-error')).toBe(true);
        expect(has('submit')).toBe(false);
        expect(page.hasUnsavedChanges()).toBe(true);
      });
    });

    describe('when the connection is lost', () => {
      it('says so, keeps the data and lets the user retry without confirming again', async () => {
        const api = apiWith();
        api.nextResolve = { kind: 'offline' };
        const { page, fill, click, has } = await open(api);
        await fill('7');

        await click('submit');

        expect(has('offline')).toBe(true);
        expect(page.hasUnsavedChanges()).toBe(true);
        expect(navigateBack).not.toHaveBeenCalled();

        api.nextResolve = null;
        await click('retry');

        expect(api.resolveCalls).toEqual([
          { id: 'a', quantity: 7, photo: PHOTO },
          { id: 'a', quantity: 7, photo: PHOTO },
        ]);
        expect(alertOptions).toHaveLength(1);
        expect(navigateBack).toHaveBeenCalledWith('/operator/item-resolution');
      });

      it('validates and confirms again when the data changed before the retry', async () => {
        const api = apiWith();
        api.nextResolve = { kind: 'offline' };
        const { fill, click, type, settle } = await open(api);
        await fill('7');
        await click('submit');
        api.nextResolve = null;

        await type('9');
        await click('retry');
        await settle();

        expect(alertOptions).toHaveLength(2);
        expect(alertOptions[1].message).toContain('9');
        expect(api.resolveCalls.map((call) => call.quantity)).toEqual([7, 9]);
      });

      it('shows the error and sends nothing when the data changed to something invalid', async () => {
        const api = apiWith();
        api.nextResolve = { kind: 'offline' };
        const { fill, click, type, el } = await open(api);
        await fill('7');
        await click('submit');

        await type('0');
        await click('retry');

        expect(el('quantity-error')?.getAttribute('data-error')).toBeTruthy();
        expect(alertOptions).toHaveLength(1);
        expect(api.resolveCalls).toHaveLength(1);
      });

      it('does not ask again when the data is the same', async () => {
        const api = apiWith();
        api.nextResolve = { kind: 'offline' };
        const { fill, click } = await open(api);
        await fill('7');
        await click('submit');
        api.nextResolve = null;

        await click('retry');

        expect(alertOptions).toHaveLength(1);
        expect(api.resolveCalls).toHaveLength(2);
      });

      it('clears the message when the next attempt works', async () => {
        const api = apiWith();
        api.nextResolve = { kind: 'offline' };
        const { fill, click, has } = await open(api);
        await fill('7');
        await click('submit');
        api.nextResolve = null;

        await click('retry');

        expect(has('offline')).toBe(false);
      });
    });
  });

  describe('an answer that arrives after the user left', () => {
    const inFlight = async (outcome: ResolveOutcome) => {
      const api = apiWith();
      let finish: (value: ResolveOutcome) => void = () => undefined;
      api.nextResolve = new Promise<ResolveOutcome>((resolve) => (finish = resolve));
      const opened = await open(api);
      await opened.fill('7');
      opened.el('submit')!.click();
      await opened.settle();
      expect(api.resolveCalls).toHaveLength(1);
      return { ...opened, answer: async () => (finish(outcome), await opened.settle()) };
    };

    it('does not navigate back when the page was left', async () => {
      const { harness, answer } = await inFlight({ kind: 'resolved' });

      harness.fixture.destroy();
      await answer();

      expect(navigateBack).not.toHaveBeenCalled();
    });

    it('does not navigate, nor mark another record as finished, when the route moved on', async () => {
      const { harness, answer, settle, fill, page } = await inFlight({ kind: 'resolved' });

      await harness.navigateByUrl('/items/b/resolve', ItemResolvePage);
      await settle();
      await fill('4');
      await answer();

      expect(navigateBack).not.toHaveBeenCalled();
      expect(page.hasUnsavedChanges()).toBe(true);
    });

    it('shows no refusal of another record on the one now in front', async () => {
      const { harness, answer, settle, has } = await inFlight({
        kind: 'rejected',
        message: 'Not allowed.',
      });

      await harness.navigateByUrl('/items/b/resolve', ItemResolvePage);
      await settle();
      await answer();

      expect(has('rejected')).toBe(false);
    });
  });

  describe('the state of the record', () => {
    it('does not offer the action when the item is no longer in ERROR', async () => {
      const api = apiWith();
      api.records.set('a', { ...api.records.get('a')!, inError: false });

      const { has } = await open(api);

      expect(has('not-in-error')).toBe(true);
      expect(has('submit')).toBe(false);
    });

    it('says so when the item does not exist', async () => {
      const { has } = await open(apiWith(), '/items/zzz/resolve');

      expect(has('missing')).toBe(true);
      expect(has('submit')).toBe(false);
    });

    it('checks the record again when the user comes back to the form', async () => {
      const { api, host, settle, has } = await open(apiWith());
      expect(has('submit')).toBe(true);
      api.records.set('a', { ...api.records.get('a')!, inError: false });

      host.dispatchEvent(new CustomEvent('ionViewWillEnter'));
      await settle();

      expect(has('submit')).toBe(false);
    });
  });

  describe('a second record', () => {
    it('shows nothing the user entered for the first one', async () => {
      const { harness, host, settle, fill, el, has, page } = await open(apiWith());
      await fill('9');
      expect(page.hasUnsavedChanges()).toBe(true);

      await harness.navigateByUrl('/items/b/resolve', ItemResolvePage);
      await settle();

      expect(el('item-code')?.textContent).toContain('ITEM-B');
      expect(host.textContent).not.toContain('ITEM-A');
      expect((host.querySelector('ion-input') as HTMLIonInputElement).value ?? '').toBe('');
      expect(has('photo-preview')).toBe(false);
      expect(page.hasUnsavedChanges()).toBe(false);
    });

    it('does not carry a message of the first one either', async () => {
      const api = apiWith();
      api.nextResolve = { kind: 'rejected', message: 'Not allowed.' };
      const { harness, settle, fill, click, has } = await open(api);
      await fill('9');
      await click('submit');
      expect(has('rejected')).toBe(true);

      await harness.navigateByUrl('/items/b/resolve', ItemResolvePage);
      await settle();

      expect(has('rejected')).toBe(false);
    });
  });
});
