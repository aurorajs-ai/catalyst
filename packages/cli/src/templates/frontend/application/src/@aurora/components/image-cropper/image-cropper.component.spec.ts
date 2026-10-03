/**
 * Specs for `au-image-cropper` (capability `frontend-image-cropper`).
 *
 * The cropperjs engine (loading + `$toCanvas`/`toBlob` export) sits behind `IMAGE_CROPPER_ENGINE`,
 * so these specs drive the component through a fake engine: they prove what the component
 * decides — when it exports, with which options, what it emits — not what the library draws.
 */
import '@angular/compiler';
import { type ComponentRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ImageCropper } from './image-cropper.component';
import { IMAGE_CROPPER_ENGINE, type ImageCropperEngine } from './image-cropper.engine';

function makeEngine(blob: Blob | null = new Blob(['x'], { type: 'image/webp' })) {
  return {
    load: vi.fn().mockResolvedValue(undefined),
    export: vi.fn().mockResolvedValue(blob),
  } satisfies ImageCropperEngine;
}

async function render(
  engine: ImageCropperEngine,
  inputs: Record<string, unknown> = {},
): Promise<{ fixture: ComponentFixture<ImageCropper>; ref: ComponentRef<ImageCropper> }> {
  TestBed.configureTestingModule({
    imports: [ImageCropper],
    providers: [{ provide: IMAGE_CROPPER_ENGINE, useValue: engine }],
  });
  const fixture = TestBed.createComponent(ImageCropper);
  fixture.componentRef.setInput('src', 'blob:test-image');
  for (const [name, value] of Object.entries(inputs)) {
    fixture.componentRef.setInput(name, value);
  }
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  return { fixture, ref: fixture.componentRef };
}

function button(fixture: ComponentFixture<ImageCropper>, testId: string): HTMLButtonElement {
  return fixture.nativeElement.querySelector(`[data-testid="${testId}"]`) as HTMLButtonElement;
}

describe('ImageCropper', () => {
  describe('confirming', () => {
    it('exports the selection with the configured size, type and quality and emits the Blob', async () => {
      const blob = new Blob(['webp-bytes'], { type: 'image/webp' });
      const engine = makeEngine(blob);
      const { fixture } = await render(engine, {
        outputWidth: 128,
        outputHeight: 96,
        outputType: 'image/png',
        outputQuality: 0.5,
      });
      const cropped = vi.fn();
      fixture.componentInstance.cropped.subscribe(cropped);

      button(fixture, 'confirm').click();
      await fixture.whenStable();

      expect(engine.export).toHaveBeenCalledOnce();
      const [selection, options] = engine.export.mock.calls[0];
      expect((selection as HTMLElement).tagName).toBe('CROPPER-SELECTION');
      expect(options).toEqual({ width: 128, height: 96, type: 'image/png', quality: 0.5 });
      expect(cropped).toHaveBeenCalledExactlyOnceWith(blob);
    });

    it('defaults to a 256 x 256 WebP export', async () => {
      const engine = makeEngine();
      const { fixture } = await render(engine);

      button(fixture, 'confirm').click();
      await fixture.whenStable();

      expect(engine.export.mock.calls[0][1]).toMatchObject({
        width: 256,
        height: 256,
        type: 'image/webp',
      });
    });

    it('emits failed, and no Blob, when the engine cannot produce a Blob', async () => {
      const engine = makeEngine(null);
      const { fixture } = await render(engine);
      const cropped = vi.fn();
      const failed = vi.fn();
      fixture.componentInstance.cropped.subscribe(cropped);
      fixture.componentInstance.failed.subscribe(failed);

      button(fixture, 'confirm').click();
      await fixture.whenStable();

      expect(engine.export).toHaveBeenCalledOnce();
      expect(cropped).not.toHaveBeenCalled();
      expect(failed).toHaveBeenCalledOnce();
    });

    it('emits failed, and no Blob, when the export rejects, and can confirm again', async () => {
      const engine = makeEngine();
      engine.export.mockRejectedValueOnce(new Error('boom'));
      const { fixture } = await render(engine);
      const cropped = vi.fn();
      const failed = vi.fn();
      fixture.componentInstance.cropped.subscribe(cropped);
      fixture.componentInstance.failed.subscribe(failed);

      button(fixture, 'confirm').click();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(failed).toHaveBeenCalledOnce();
      expect(cropped).not.toHaveBeenCalled();
      expect(button(fixture, 'confirm').disabled).toBe(false);
    });

    it('does not emit failed when a Blob is produced', async () => {
      const { fixture } = await render(makeEngine());
      const failed = vi.fn();
      fixture.componentInstance.failed.subscribe(failed);

      button(fixture, 'confirm').click();
      await fixture.whenStable();

      expect(failed).not.toHaveBeenCalled();
    });
  });

  describe('loading', () => {
    it('emits failed, renders no canvas and keeps Confirm disabled when the engine cannot load', async () => {
      const engine = makeEngine();
      engine.load.mockRejectedValueOnce(new Error('chunk gone'));
      TestBed.configureTestingModule({
        imports: [ImageCropper],
        providers: [{ provide: IMAGE_CROPPER_ENGINE, useValue: engine }],
      });
      const fixture = TestBed.createComponent(ImageCropper);
      fixture.componentRef.setInput('src', 'blob:test-image');
      const failed = vi.fn();
      fixture.componentInstance.failed.subscribe(failed);

      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(failed).toHaveBeenCalledOnce();
      expect(fixture.nativeElement.querySelector('cropper-canvas')).toBeNull();
      expect(button(fixture, 'confirm').disabled).toBe(true);
    });
  });

  describe('cancelling', () => {
    it('emits cancelled and never exports or emits a Blob', async () => {
      const engine = makeEngine();
      const { fixture } = await render(engine);
      const cropped = vi.fn();
      const cancelled = vi.fn();
      fixture.componentInstance.cropped.subscribe(cropped);
      fixture.componentInstance.cancelled.subscribe(cancelled);

      button(fixture, 'cancel').click();
      await fixture.whenStable();

      expect(cancelled).toHaveBeenCalledOnce();
      expect(cropped).not.toHaveBeenCalled();
      expect(engine.export).not.toHaveBeenCalled();
    });
  });

  describe('rendering', () => {
    it('renders no cropper element until the engine has loaded', () => {
      const engine = {
        load: vi.fn().mockReturnValue(new Promise<void>(() => undefined)),
        export: vi.fn(),
      } satisfies ImageCropperEngine;
      TestBed.configureTestingModule({
        imports: [ImageCropper],
        providers: [{ provide: IMAGE_CROPPER_ENGINE, useValue: engine }],
      });
      const fixture = TestBed.createComponent(ImageCropper);
      fixture.componentRef.setInput('src', 'blob:test-image');
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('cropper-selection')).toBeNull();
      expect(button(fixture, 'confirm').disabled).toBe(true);
    });

    it('passes the aspect ratio to the selection and the URL to the image', async () => {
      const { fixture } = await render(makeEngine(), { aspectRatio: 1.5 });

      const selection = fixture.nativeElement.querySelector('cropper-selection') as HTMLElement;
      const image = fixture.nativeElement.querySelector('cropper-image') as HTMLElement;
      expect(selection.getAttribute('aspect-ratio')).toBe('1.5');
      expect(image.getAttribute('src')).toBe('blob:test-image');
    });

    it('keeps the frame fixed and lets a drag move the image inside it', async () => {
      const { fixture } = await render(makeEngine());

      const selection = fixture.nativeElement.querySelector('cropper-selection') as HTMLElement;
      const handles = [...fixture.nativeElement.querySelectorAll('cropper-handle')].map(
        (handle: Element) => handle.getAttribute('action'),
      );
      expect(selection.hasAttribute('movable')).toBe(false);
      // A "move" handle on the canvas and another inside the frame: since the frame is not movable,
      // a drag on either moves the image, and none draws a new frame.
      expect(handles).toEqual(['move', 'move']);
      expect(selection.querySelector('cropper-handle')?.getAttribute('action')).toBe('move');
      expect(
        fixture.nativeElement.querySelector('cropper-image').hasAttribute('translatable'),
      ).toBe(true);
    });

    it('masks the selection as a circle only for shape "circle"', async () => {
      const circle = await render(makeEngine(), { shape: 'circle' });
      const circleSelection = circle.fixture.nativeElement.querySelector('cropper-selection');
      expect(circleSelection.classList.contains('rounded-full')).toBe(true);
      TestBed.resetTestingModule();

      const rect = await render(makeEngine(), { shape: 'rect' });
      const rectSelection = rect.fixture.nativeElement.querySelector('cropper-selection');
      expect(rectSelection.classList.contains('rounded-full')).toBe(false);
    });

    it('shows the labels it is given', async () => {
      const { fixture } = await render(makeEngine(), {
        confirmLabel: 'Use photo',
        cancelLabel: 'Discard',
      });

      expect(button(fixture, 'confirm').textContent).toContain('Use photo');
      expect(button(fixture, 'cancel').textContent).toContain('Discard');
    });
  });

  describe('file sources', () => {
    const original = { create: URL.createObjectURL, revoke: URL.revokeObjectURL };

    afterEach(() => {
      URL.createObjectURL = original.create;
      URL.revokeObjectURL = original.revoke;
    });

    it('turns a File into an object URL and revokes it on destroy', async () => {
      const create = vi.fn().mockReturnValue('blob:from-file');
      const revoke = vi.fn();
      URL.createObjectURL = create;
      URL.revokeObjectURL = revoke;
      const file = new File(['img'], 'photo.jpg', { type: 'image/jpeg' });

      const { fixture } = await render(makeEngine(), { src: file });

      expect(create).toHaveBeenCalledWith(file);
      expect(fixture.nativeElement.querySelector('cropper-image').getAttribute('src')).toBe(
        'blob:from-file',
      );

      fixture.destroy();
      expect(revoke).toHaveBeenCalledWith('blob:from-file');
    });
  });
});
