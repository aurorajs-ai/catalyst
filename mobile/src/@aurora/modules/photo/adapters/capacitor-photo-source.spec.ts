import { CameraLike, CapacitorPhotoSource } from './capacitor-photo-source';

const JPEG_URL = 'https://localhost/_capacitor_file_/photo.jpg';

function camera(overrides: Partial<CameraLike> = {}): CameraLike & {
  takePhoto: ReturnType<typeof vi.fn>;
  chooseFromGallery: ReturnType<typeof vi.fn>;
} {
  return {
    takePhoto: vi.fn(async () => ({ webPath: JPEG_URL })),
    chooseFromGallery: vi.fn(async () => ({ results: [{ webPath: JPEG_URL }] })),
    ...overrides,
  } as never;
}

const failure = (code: string, message = 'native failure') =>
  Object.assign(new Error(message), { code });

// jsdom's Blob and the Response of Node do not cooperate: the stand-in only answers `blob()`
const fetchBlob = (bytes: string) =>
  vi.fn(async (_url: string) => ({ blob: async () => new Blob([bytes]) }) as Response);

describe('CapacitorPhotoSource', () => {
  it('takes a photo and reads it from the address the plugin returns', async () => {
    const fetcher = fetchBlob('camera-bytes');
    const source = new CapacitorPhotoSource(camera(), fetcher);

    const result = await source.take();

    expect(fetcher).toHaveBeenCalledWith(JPEG_URL);
    expect(result.kind).toBe('picked');
    if (result.kind === 'picked') expect(await result.blob.text()).toBe('camera-bytes');
  });

  it('asks the camera for one photo with the orientation corrected', async () => {
    const plugin = camera();

    await new CapacitorPhotoSource(plugin, fetchBlob('x')).take();

    expect(plugin.takePhoto).toHaveBeenCalledWith(
      expect.objectContaining({ correctOrientation: true, saveToGallery: false }),
    );
  });

  it('chooses one photo from the gallery', async () => {
    const plugin = camera();
    const source = new CapacitorPhotoSource(plugin, fetchBlob('gallery-bytes'));

    const result = await source.choose();

    expect(plugin.chooseFromGallery).toHaveBeenCalledWith(
      expect.objectContaining({ allowMultipleSelection: false, correctOrientation: true }),
    );
    expect(result.kind).toBe('picked');
  });

  it('treats an empty gallery selection as cancelled', async () => {
    const source = new CapacitorPhotoSource(
      camera({ chooseFromGallery: vi.fn(async () => ({ results: [] })) } as never),
      fetchBlob('x'),
    );

    expect(await source.choose()).toEqual({ kind: 'cancelled' });
  });

  it.each(['OS-PLUG-CAMR-0006', 'OS-PLUG-CAMR-0020'])(
    'treats %s (the user closed it) as cancelled, not as an error',
    async (code) => {
      const plugin = camera({
        takePhoto: vi.fn(async () => {
          throw failure(code);
        }),
        chooseFromGallery: vi.fn(async () => {
          throw failure(code);
        }),
      } as never);
      const source = new CapacitorPhotoSource(plugin, fetchBlob('x'));

      expect(await source.take()).toEqual({ kind: 'cancelled' });
      expect(await source.choose()).toEqual({ kind: 'cancelled' });
    },
  );

  it('reports a camera permission that was denied', async () => {
    const source = new CapacitorPhotoSource(
      camera({
        takePhoto: vi.fn(async () => {
          throw failure('OS-PLUG-CAMR-0003');
        }),
      } as never),
      fetchBlob('x'),
    );

    expect(await source.take()).toEqual({ kind: 'denied', source: 'camera' });
  });

  it('reports a gallery permission that was denied', async () => {
    const source = new CapacitorPhotoSource(
      camera({
        chooseFromGallery: vi.fn(async () => {
          throw failure('OS-PLUG-CAMR-0005');
        }),
      } as never),
      fetchBlob('x'),
    );

    expect(await source.choose()).toEqual({ kind: 'denied', source: 'gallery' });
  });

  it('reports a device without a camera', async () => {
    const source = new CapacitorPhotoSource(
      camera({
        takePhoto: vi.fn(async () => {
          throw failure('OS-PLUG-CAMR-0007');
        }),
      } as never),
      fetchBlob('x'),
    );

    expect(await source.take()).toEqual({ kind: 'unavailable' });
  });

  it('lets any other failure surface, so a defect is not mistaken for a choice of the user', async () => {
    const source = new CapacitorPhotoSource(
      camera({
        takePhoto: vi.fn(async () => {
          throw failure('OS-PLUG-CAMR-0010', 'Could not take photo');
        }),
      } as never),
      fetchBlob('x'),
    );

    await expect(source.take()).rejects.toThrow('Could not take photo');
  });
});
