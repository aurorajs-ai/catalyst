import type { CameraPlugin } from '@capacitor/camera';
import { PhotoSource, RawPhotoResult } from '../ports/photo-source';

/** The part of the plugin this adapter uses; a test passes a stand-in. */
export type CameraLike = Pick<CameraPlugin, 'takePhoto' | 'chooseFromGallery'>;
type Fetcher = (url: string) => Promise<Response>;

/** Structured error codes of `@capacitor/camera` 9 (its README, "Error codes"). */
const CANCELLED = ['OS-PLUG-CAMR-0006', 'OS-PLUG-CAMR-0020'];
const CAMERA_DENIED = 'OS-PLUG-CAMR-0003';
const GALLERY_DENIED = 'OS-PLUG-CAMR-0005';
const NO_CAMERA = 'OS-PLUG-CAMR-0007';

/**
 * Camera and gallery of a device, through `@capacitor/camera`. The plugin hands back a path that
 * the web view can read, not the bytes, so the file is fetched from it.
 */
export class CapacitorPhotoSource extends PhotoSource {
  constructor(
    private readonly camera: CameraLike,
    private readonly fetchPath: Fetcher = (url) => fetch(url),
  ) {
    super();
  }

  override async take(): Promise<RawPhotoResult> {
    try {
      const photo = await this.camera.takePhoto({
        correctOrientation: true,
        saveToGallery: false,
        quality: 90,
      });
      return await this.read(photo.webPath);
    } catch (error) {
      return this.classify(error);
    }
  }

  override async choose(): Promise<RawPhotoResult> {
    try {
      const { results } = await this.camera.chooseFromGallery({
        allowMultipleSelection: false,
        correctOrientation: true,
        quality: 90,
      });
      return await this.read(results[0]?.webPath);
    } catch (error) {
      return this.classify(error);
    }
  }

  private async read(path: string | undefined): Promise<RawPhotoResult> {
    if (!path) return { kind: 'cancelled' };
    const response = await this.fetchPath(path);
    return { kind: 'picked', blob: await response.blob() };
  }

  private classify(error: unknown): RawPhotoResult {
    const code = errorCode(error);
    if (code && CANCELLED.includes(code)) return { kind: 'cancelled' };
    if (code === CAMERA_DENIED) return { kind: 'denied', source: 'camera' };
    if (code === GALLERY_DENIED) return { kind: 'denied', source: 'gallery' };
    if (code === NO_CAMERA) return { kind: 'unavailable' };
    throw error;
  }
}

function errorCode(error: unknown): string | null {
  if (typeof error !== 'object' || error === null || !('code' in error)) return null;
  return typeof error.code === 'string' ? error.code : null;
}
