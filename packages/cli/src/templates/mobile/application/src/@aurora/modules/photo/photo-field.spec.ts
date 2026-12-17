import { ApplicationInitStatus } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { provideLang } from '../lang';
import { PhotoField } from './photo-field';
import { PhotoOutcome, PhotoService } from './photo-service';

describe('PhotoField', () => {
  const take = vi.fn<() => Promise<PhotoOutcome>>();
  const choose = vi.fn<() => Promise<PhotoOutcome>>();
  const file = new File(['jpeg'], 'photo.jpg', { type: 'image/jpeg' });
  const revoked: string[] = [];

  async function render(value: File | null = null) {
    URL.createObjectURL = vi.fn(() => 'blob:preview');
    URL.revokeObjectURL = vi.fn((url: string) => void revoked.push(url));
    TestBed.configureTestingModule({
      providers: [
        provideIonicAngular({ mode: 'md' }),
        ...provideLang(),
        { provide: PhotoService, useValue: { take, choose } },
      ],
    });
    await TestBed.inject(ApplicationInitStatus).donePromise;
    const fixture = TestBed.createComponent(PhotoField);
    fixture.componentRef.setInput('value', value);
    fixture.detectChanges();
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    const click = async (testId: string): Promise<void> => {
      (host.querySelector(`[data-testid="${testId}"]`) as HTMLElement).click();
      await fixture.whenStable();
      fixture.detectChanges();
    };
    const has = (testId: string): boolean =>
      host.querySelector(`[data-testid="${testId}"]`) !== null;
    return { fixture, host, click, has };
  }

  beforeEach(() => {
    take.mockReset();
    choose.mockReset();
    revoked.length = 0;
  });

  it('shows no preview and nothing to remove until there is a photo', async () => {
    const { has } = await render();

    expect(has('photo-preview')).toBe(false);
    expect(has('photo-remove')).toBe(false);
    expect(has('photo-take')).toBe(true);
    expect(has('photo-choose')).toBe(true);
  });

  it('takes a photo and shows it', async () => {
    take.mockResolvedValue({ kind: 'photo', file });
    const { fixture, click, has, host } = await render();

    await click('photo-take');

    expect(fixture.componentInstance.value()).toBe(file);
    expect(has('photo-preview')).toBe(true);
    expect(host.querySelector('img')?.getAttribute('src')).toBe('blob:preview');
  });

  it('chooses a photo from the gallery and shows it', async () => {
    choose.mockResolvedValue({ kind: 'photo', file });
    const { fixture, click, has } = await render();

    await click('photo-choose');

    expect(fixture.componentInstance.value()).toBe(file);
    expect(has('photo-preview')).toBe(true);
  });

  it('removes the photo before sending, and releases its preview', async () => {
    const { fixture, click, has } = await render(file);

    await click('photo-remove');

    expect(fixture.componentInstance.value()).toBeNull();
    expect(has('photo-preview')).toBe(false);
    expect(revoked).toContain('blob:preview');
  });

  it('treats cancelling as nothing: no change and no message', async () => {
    take.mockResolvedValue({ kind: 'cancelled' });
    const { fixture, click, has } = await render(file);

    await click('photo-take');

    expect(fixture.componentInstance.value()).toBe(file);
    expect(has('photo-notice')).toBe(false);
  });

  it('explains how to enable the camera when it was denied, and still offers the gallery', async () => {
    take.mockResolvedValue({ kind: 'denied', source: 'camera' });
    const { click, has, host } = await render();

    await click('photo-take');

    expect(host.querySelector('[data-testid="photo-notice"]')?.getAttribute('data-notice')).toBe(
      'camera-denied',
    );
    expect(host.querySelector('[data-testid="photo-notice"]')?.textContent).toMatch(/settings/i);
    expect(has('photo-choose')).toBe(true);
    expect(
      (host.querySelector('[data-testid="photo-choose"]') as HTMLButtonElement).hasAttribute(
        'disabled',
      ),
    ).toBe(false);
  });

  it('can still choose from the gallery after the camera was denied', async () => {
    take.mockResolvedValue({ kind: 'denied', source: 'camera' });
    choose.mockResolvedValue({ kind: 'photo', file });
    const { fixture, click, has } = await render();

    await click('photo-take');
    await click('photo-choose');

    expect(fixture.componentInstance.value()).toBe(file);
    expect(has('photo-notice')).toBe(false);
  });

  it('explains how to enable the gallery when it was denied', async () => {
    choose.mockResolvedValue({ kind: 'denied', source: 'gallery' });
    const { click, host } = await render();

    await click('photo-choose');

    expect(host.querySelector('[data-testid="photo-notice"]')?.getAttribute('data-notice')).toBe(
      'gallery-denied',
    );
  });

  it.each([
    ['unavailable', 'no-camera'],
    ['unreadable', 'unreadable'],
  ] as const)('tells the user about a %s photo source', async (kind, notice) => {
    take.mockResolvedValue({ kind });
    const { click, host } = await render();

    await click('photo-take');

    expect(host.querySelector('[data-testid="photo-notice"]')?.getAttribute('data-notice')).toBe(
      notice,
    );
  });

  it('shows a message, and keeps the photo it had, when the device fails', async () => {
    take.mockRejectedValue(new Error('native failure'));
    const { fixture, click, host } = await render(file);

    await click('photo-take');

    expect(fixture.componentInstance.value()).toBe(file);
    expect(host.querySelector('[data-testid="photo-notice"]')?.getAttribute('data-notice')).toBe(
      'failed',
    );
  });

  it('opens the camera once when it is tapped twice', async () => {
    let finish: (outcome: PhotoOutcome) => void = () => undefined;
    take.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    const { fixture, host } = await render();
    const button = host.querySelector('[data-testid="photo-take"]') as HTMLElement;

    button.click();
    button.click();
    finish({ kind: 'cancelled' });
    await fixture.whenStable();

    expect(take).toHaveBeenCalledTimes(1);
  });

  it('puts the remove action with the photo it removes, in words', async () => {
    const { host } = await render(file);

    const card = host.querySelector('[data-testid="photo-preview"]')!;
    const remove = card.querySelector('[data-testid="photo-remove"]');
    expect(remove?.textContent?.trim()).toBe('Remove photo');
    expect(host.querySelector('img')?.getAttribute('alt')).toBeTruthy();
  });
});
