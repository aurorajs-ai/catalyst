import {
  CUSTOM_ELEMENTS_SCHEMA,
  Component,
  type ElementRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { IMAGE_CROPPER_ENGINE } from './image-cropper.engine';

/**
 * Frames an image with a fixed, resizable selection, lets the user drag the image inside it, and
 * emits the selected area as a `Blob`.
 *
 * Wraps the cropperjs v2 web components. The library is loaded lazily the first time the
 * component is created (see `IMAGE_CROPPER_ENGINE`), so a screen that never crops never pays
 * for it. With `shape="circle"` the selection is drawn as a circle, but the emitted image is the
 * rectangular selection at `outputWidth` x `outputHeight`: whoever shows it rounds it.
 * The component knows nothing about what happens to the Blob; the consumer encodes or uploads it.
 */
@Component({
  selector: 'au-image-cropper',
  imports: [HlmButtonImports],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  host: { class: 'block' },
  template: `
    <div class="space-y-3">
      @if (ready()) {
        <cropper-canvas
          class="block h-72 w-full"
          background
        >
          <cropper-image
            alt=""
            [attr.src]="imageUrl()"
            rotatable
            scalable
            skewable
            translatable
          ></cropper-image>
          <cropper-shade hidden></cropper-shade>
          <!-- A drag anywhere, inside the frame too, moves the image: the frame itself stays put. -->
          <cropper-handle
            action="move"
            plain
          ></cropper-handle>
          <cropper-selection
            #selection
            [attr.aspect-ratio]="aspectRatio()"
            [class.rounded-full]="shape() === 'circle'"
            initial-coverage="0.8"
            resizable
          >
            <cropper-grid
              role="grid"
              covered
            ></cropper-grid>
            <cropper-crosshair centered></cropper-crosshair>
            <!-- Without its own handle a drag inside the frame has no action; the frame is not
                 movable, so "move" here moves the image as the canvas handle does. -->
            <cropper-handle
              action="move"
              theme-color="rgba(255, 255, 255, 0.35)"
            ></cropper-handle>
          </cropper-selection>
        </cropper-canvas>
      }
      <div class="flex justify-end gap-2">
        <button
          data-testid="cancel"
          type="button"
          hlmBtn
          variant="outline"
          (click)="cancelled.emit()"
        >
          {{ cancelLabel() }}
        </button>
        <button
          data-testid="confirm"
          type="button"
          [disabled]="!ready() || exporting()"
          hlmBtn
          (click)="confirm()"
        >
          {{ confirmLabel() }}
        </button>
      </div>
    </div>
  `,
})
export class ImageCropper {
  // injections
  private readonly engine = inject(IMAGE_CROPPER_ENGINE);

  // inputs
  /** Image to frame: a `File`/`Blob` (an object URL is created and revoked for it) or a URL. */
  readonly src = input.required<File | Blob | string>();
  readonly aspectRatio = input(1);
  readonly shape = input<'circle' | 'rect'>('rect');
  readonly outputWidth = input(256);
  readonly outputHeight = input(256);
  readonly outputType = input('image/webp');
  readonly outputQuality = input(0.9);
  readonly confirmLabel = input('Confirm');
  readonly cancelLabel = input('Cancel');

  // outputs
  readonly cropped = output<Blob>();
  readonly cancelled = output<void>();
  /** The cropper could not load, or the selection could not be exported (no Blob, or it threw). */
  readonly failed = output<void>();

  // signals
  protected readonly ready = signal(false);
  protected readonly exporting = signal(false);
  private readonly objectUrl = signal<string | null>(null);
  protected readonly imageUrl = computed(() => {
    const source = this.src();
    return typeof source === 'string' ? source : this.objectUrl();
  });
  private readonly selection = viewChild<ElementRef<HTMLElement>>('selection');

  constructor() {
    // A failed load (a stale lazy chunk after a deploy) would leave the cropper blank for good.
    this.engine.load().then(
      () => this.ready.set(true),
      () => this.failed.emit(),
    );

    effect((onCleanup) => {
      const source = this.src();
      if (typeof source === 'string') {
        this.objectUrl.set(null);
        return;
      }
      const url = URL.createObjectURL(source);
      this.objectUrl.set(url);
      onCleanup(() => URL.revokeObjectURL(url));
    });
  }

  protected async confirm(): Promise<void> {
    const selection = this.selection()?.nativeElement;
    if (!selection) return;

    this.exporting.set(true);
    try {
      const blob = await this.engine.export(selection, {
        width: this.outputWidth(),
        height: this.outputHeight(),
        type: this.outputType(),
        quality: this.outputQuality(),
      });
      if (blob) this.cropped.emit(blob);
      else this.failed.emit();
    } catch {
      this.failed.emit();
    } finally {
      this.exporting.set(false);
    }
  }
}
