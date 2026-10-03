/**
 * Specs for the canvas encoding of the cropperjs engine. A browser that cannot encode the requested
 * type does not fail: `toBlob` falls back to PNG, so the engine must notice the type mismatch.
 */
import { encodeCanvas } from './image-cropper.engine';

/** A canvas whose encoder only knows the given types; any other request falls back to PNG. */
function fakeCanvas(supported: string[], blobs: Record<string, Blob | null> = {}) {
  return {
    toBlob: vi.fn((cb: BlobCallback, type?: string, _quality?: number) => {
      const effective = type && supported.includes(type) ? type : 'image/png';
      cb(effective in blobs ? blobs[effective] : new Blob(['x'], { type: effective }));
    }),
  };
}

describe('encodeCanvas', () => {
  it('returns the blob as encoded when the browser supports the requested type', async () => {
    const canvas = fakeCanvas(['image/webp']);

    const blob = await encodeCanvas(canvas as unknown as HTMLCanvasElement, 'image/webp', 0.9);

    expect(blob?.type).toBe('image/webp');
    expect(canvas.toBlob).toHaveBeenCalledOnce();
  });

  it('encodes again as JPEG with the same quality when the browser fell back to another type', async () => {
    const canvas = fakeCanvas(['image/jpeg']);

    const blob = await encodeCanvas(canvas as unknown as HTMLCanvasElement, 'image/webp', 0.8);

    expect(blob?.type).toBe('image/jpeg');
    expect(canvas.toBlob).toHaveBeenCalledTimes(2);
    expect(canvas.toBlob.mock.calls[1][1]).toBe('image/jpeg');
    expect(canvas.toBlob.mock.calls[1][2]).toBe(0.8);
  });

  it('does not re-encode when the requested type is the PNG the browser falls back to', async () => {
    const canvas = fakeCanvas([]);

    const blob = await encodeCanvas(canvas as unknown as HTMLCanvasElement, 'image/png', 0.9);

    expect(blob?.type).toBe('image/png');
    expect(canvas.toBlob).toHaveBeenCalledOnce();
  });

  it('resolves null when not even JPEG can be produced', async () => {
    const canvas = fakeCanvas([], { 'image/png': null });

    const blob = await encodeCanvas(canvas as unknown as HTMLCanvasElement, 'image/webp', 0.9);

    expect(blob).toBeNull();
  });
});
