export type RawPhotoResult =
  | { kind: 'picked'; blob: Blob }
  /** Closing the camera or the gallery without choosing is not an error. */
  | { kind: 'cancelled' }
  | { kind: 'denied'; source: 'camera' | 'gallery' }
  | { kind: 'unavailable' };

/** Where a photo comes from on this platform. The result is whatever the device gives. */
export abstract class PhotoSource {
  abstract take(): Promise<RawPhotoResult>;
  abstract choose(): Promise<RawPhotoResult>;
}
