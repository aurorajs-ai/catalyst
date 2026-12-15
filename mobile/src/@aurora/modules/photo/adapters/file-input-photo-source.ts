import { PhotoSource, RawPhotoResult } from '../ports/photo-source';

/**
 * A file input, for the desktop browser (and a phone browser, where `capture` opens the camera).
 * A desktop browser has no camera chooser of its own, so taking a photo is choosing a file there.
 */
export class FileInputPhotoSource extends PhotoSource {
  constructor(private readonly document: Document) {
    super();
  }

  override take(): Promise<RawPhotoResult> {
    return this.open('environment');
  }

  override choose(): Promise<RawPhotoResult> {
    return this.open(null);
  }

  private open(capture: 'environment' | null): Promise<RawPhotoResult> {
    return new Promise((resolve) => {
      const input = this.document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.hidden = true;
      if (capture) input.setAttribute('capture', capture);

      const finish = (result: RawPhotoResult): void => {
        input.remove();
        resolve(result);
      };
      input.addEventListener('change', () => {
        const file = input.files?.[0];
        finish(file ? { kind: 'picked', blob: file } : { kind: 'cancelled' });
      });
      // Browsers that fire it tell a closed chooser from a pending one; the others never settle
      input.addEventListener('cancel', () => finish({ kind: 'cancelled' }));

      this.document.body.append(input);
      input.click();
    });
  }
}
