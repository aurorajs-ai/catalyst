import { InjectionToken } from '@angular/core';

/** How a cropped selection is rasterised into a file. */
export interface ImageCropperExportOptions {
  width: number;
  height: number;
  type: string;
  quality: number;
}

/**
 * The cropperjs-facing half of `au-image-cropper`, behind a token so the component's own logic
 * (what to export, with which options, what to emit) is testable without drawing a canvas.
 */
export interface ImageCropperEngine {
  /** Registers the cropperjs custom elements; resolves once `<cropper-*>` tags are upgradable. */
  load(): Promise<void>;
  /** Rasterises the selection, or resolves `null` when the browser cannot encode `type`. */
  export(selection: HTMLElement, options: ImageCropperExportOptions): Promise<Blob | null>;
}

/**
 * cropperjs is imported dynamically, never statically: the component sits in the `@aurora`
 * barrel, and a static `import 'cropperjs'` would pull the library (and its element
 * registration side effect) into every consumer of the barrel instead of its own lazy chunk.
 */
export const cropperjsEngine: ImageCropperEngine = {
  async load() {
    await import('cropperjs');
  },
  async export(selection, { width, height, type, quality }) {
    const { CropperSelection } = await import('cropperjs');
    if (!(selection instanceof CropperSelection)) return null;

    const canvas = await selection.$toCanvas({ width, height });
    return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
  },
};

export const IMAGE_CROPPER_ENGINE = new InjectionToken<ImageCropperEngine>('IMAGE_CROPPER_ENGINE', {
  providedIn: 'root',
  factory: () => cropperjsEngine,
});
