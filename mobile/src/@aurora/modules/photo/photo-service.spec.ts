import { fitWithin, MAX_PHOTO_SIDE, PhotoService } from './photo-service';
import { DecodedImage, ImageCodec, PhotoSize } from './ports/image-codec';
import { PhotoSource, RawPhotoResult } from './ports/photo-source';

class ScriptedSource extends PhotoSource {
  constructor(private readonly result: RawPhotoResult) {
    super();
  }
  override take = async (): Promise<RawPhotoResult> => this.result;
  override choose = async (): Promise<RawPhotoResult> => this.result;
}

/** Records the size the photo is drawn at, so a test sees the reduction without a canvas. */
class RecordingCodec extends ImageCodec {
  drawnAt: PhotoSize | null = null;
  closed = false;
  constructor(private readonly size: PhotoSize | 'unreadable') {
    super();
  }
  override async decode(): Promise<DecodedImage> {
    if (this.size === 'unreadable') throw new Error('not an image');
    return {
      ...this.size,
      toJpeg: async (target) => {
        this.drawnAt = target;
        return new Blob(['jpeg-bytes']);
      },
      close: () => {
        this.closed = true;
      },
    };
  }
}

const picked = (type = 'image/jpeg'): RawPhotoResult => ({
  kind: 'picked',
  blob: new Blob(['original'], { type }),
});

describe('fitWithin', () => {
  it('reduces a landscape photo to the limit on its width, keeping the proportions', () => {
    expect(fitWithin({ width: 4000, height: 3000 }, 1920)).toEqual({ width: 1920, height: 1440 });
  });

  it('reduces a portrait photo to the limit on its height, keeping the proportions', () => {
    expect(fitWithin({ width: 3000, height: 4000 }, 1920)).toEqual({ width: 1440, height: 1920 });
  });

  it('reduces a square photo on both sides', () => {
    expect(fitWithin({ width: 5000, height: 5000 }, 1920)).toEqual({ width: 1920, height: 1920 });
  });

  it('never enlarges a photo that already fits', () => {
    expect(fitWithin({ width: 800, height: 600 }, 1920)).toEqual({ width: 800, height: 600 });
  });

  it('leaves a photo that is exactly the limit as it is', () => {
    expect(fitWithin({ width: 1920, height: 1080 }, 1920)).toEqual({ width: 1920, height: 1080 });
  });

  it('never goes over the limit after rounding, nor below one pixel', () => {
    const wide = fitWithin({ width: 100000, height: 7 }, 1920);
    expect(wide.width).toBe(1920);
    expect(wide.height).toBeGreaterThanOrEqual(1);
    const odd = fitWithin({ width: 4001, height: 3001 }, 1920);
    expect(Math.max(odd.width, odd.height)).toBeLessThanOrEqual(1920);
  });
});

describe('PhotoService', () => {
  const service = (source: PhotoSource, codec: ImageCodec) => new PhotoService(source, codec);

  it('limits the longest side to 1920 pixels', async () => {
    const codec = new RecordingCodec({ width: 4032, height: 3024 });

    const outcome = await service(new ScriptedSource(picked()), codec).take();

    expect(MAX_PHOTO_SIDE).toBe(1920);
    expect(outcome.kind).toBe('photo');
    expect(codec.drawnAt).toEqual({ width: 1920, height: 1440 });
  });

  it('sends a small photo at its own size', async () => {
    const codec = new RecordingCodec({ width: 640, height: 480 });

    await service(new ScriptedSource(picked()), codec).choose();

    expect(codec.drawnAt).toEqual({ width: 640, height: 480 });
  });

  it('always answers a JPEG file, whatever the device returned (HEIC, PNG, WebP)', async () => {
    for (const type of ['image/heic', 'image/png', 'image/webp', '']) {
      const outcome = await service(
        new ScriptedSource(picked(type)),
        new RecordingCodec({ width: 100, height: 100 }),
      ).choose();

      expect(outcome.kind).toBe('photo');
      if (outcome.kind === 'photo') {
        expect(outcome.file.type).toBe('image/jpeg');
        expect(outcome.file.name).toBe('photo.jpg');
        expect(await outcome.file.text()).toBe('jpeg-bytes');
      }
    }
  });

  it('releases the decoded image', async () => {
    const codec = new RecordingCodec({ width: 100, height: 100 });

    await service(new ScriptedSource(picked()), codec).take();

    expect(codec.closed).toBe(true);
  });

  it('reports a file that cannot be read as an image, without an error', async () => {
    const outcome = await service(
      new ScriptedSource(picked('image/heic')),
      new RecordingCodec('unreadable'),
    ).choose();

    expect(outcome).toEqual({ kind: 'unreadable' });
  });

  it('treats cancelling as a result, not as a failure', async () => {
    const outcome = await service(
      new ScriptedSource({ kind: 'cancelled' }),
      new RecordingCodec({ width: 1, height: 1 }),
    ).take();

    expect(outcome).toEqual({ kind: 'cancelled' });
  });

  it('reports which access was denied', async () => {
    const outcome = await service(
      new ScriptedSource({ kind: 'denied', source: 'camera' }),
      new RecordingCodec({ width: 1, height: 1 }),
    ).take();

    expect(outcome).toEqual({ kind: 'denied', source: 'camera' });
  });

  it('reports a device without a camera', async () => {
    const outcome = await service(
      new ScriptedSource({ kind: 'unavailable' }),
      new RecordingCodec({ width: 1, height: 1 }),
    ).take();

    expect(outcome).toEqual({ kind: 'unavailable' });
  });
});
