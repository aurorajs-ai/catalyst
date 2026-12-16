import { inject, Provider } from '@angular/core';
import { Camera } from '@capacitor/camera';
import { Capacitor } from '@capacitor/core';
import { CanvasImageCodec } from './adapters/canvas-image-codec';
import { CapacitorPhotoSource } from './adapters/capacitor-photo-source';
import { FileInputPhotoSource } from './adapters/file-input-photo-source';
import { PhotoService } from './photo-service';
import { ImageCodec } from './ports/image-codec';
import { PhotoSource } from './ports/photo-source';

/** A device uses its camera and gallery; a desktop browser, a file input. */
export const providePhoto = (): Provider[] => [
  {
    provide: PhotoSource,
    useFactory: (): PhotoSource =>
      Capacitor.isNativePlatform()
        ? new CapacitorPhotoSource(Camera)
        : new FileInputPhotoSource(document),
  },
  { provide: ImageCodec, useFactory: (): ImageCodec => new CanvasImageCodec(document) },
  {
    provide: PhotoService,
    useFactory: (): PhotoService => new PhotoService(inject(PhotoSource), inject(ImageCodec)),
  },
];
