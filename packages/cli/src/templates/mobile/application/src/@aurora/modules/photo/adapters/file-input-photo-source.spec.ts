import { FileInputPhotoSource } from './file-input-photo-source';

describe('FileInputPhotoSource', () => {
  afterEach(() => (document.body.innerHTML = ''));

  const input = (): HTMLInputElement => document.querySelector('input[type="file"]')!;

  function choose(files: File[]): void {
    const element = input();
    Object.defineProperty(element, 'files', { value: files, configurable: true });
    element.dispatchEvent(new Event('change'));
  }

  it('opens a file chooser limited to images and resolves with the chosen file', async () => {
    const opened = vi
      .spyOn(HTMLInputElement.prototype, 'click')
      .mockImplementation(() => undefined);
    const source = new FileInputPhotoSource(document);
    const pending = source.choose();

    expect(input().accept).toBe('image/*');
    expect(input().hasAttribute('capture')).toBe(false);
    choose([new File(['bytes'], 'a.png', { type: 'image/png' })]);

    const result = await pending;
    expect(result.kind).toBe('picked');
    if (result.kind === 'picked') expect(await result.blob.text()).toBe('bytes');
    expect(opened).toHaveBeenCalledTimes(1);
    opened.mockRestore();
  });

  it('asks a phone browser for the rear camera when taking a photo', async () => {
    const source = new FileInputPhotoSource(document);
    const pending = source.take();

    expect(input().getAttribute('capture')).toBe('environment');
    choose([new File(['bytes'], 'a.jpg', { type: 'image/jpeg' })]);
    expect((await pending).kind).toBe('picked');
  });

  it('treats closing the chooser as cancelled', async () => {
    const source = new FileInputPhotoSource(document);
    const pending = source.choose();

    input().dispatchEvent(new Event('cancel'));

    expect(await pending).toEqual({ kind: 'cancelled' });
  });

  it('treats a change without a file as cancelled', async () => {
    const source = new FileInputPhotoSource(document);
    const pending = source.choose();

    choose([]);

    expect(await pending).toEqual({ kind: 'cancelled' });
  });

  it('leaves nothing behind in the page', async () => {
    const source = new FileInputPhotoSource(document);
    const pending = source.choose();
    choose([new File(['b'], 'a.png', { type: 'image/png' })]);
    await pending;

    expect(document.querySelector('input[type="file"]')).toBeNull();
  });
});
