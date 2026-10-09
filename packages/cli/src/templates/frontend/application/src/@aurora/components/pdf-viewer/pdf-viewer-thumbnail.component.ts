import { Component, type ElementRef, effect, input, output, viewChild } from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import type { PdfDocumentHandle } from './pdf-viewer.engine';

/** CSS width of a rendered thumbnail; the height follows the page's aspect ratio. */
const THUMBNAIL_WIDTH = 112;

/**
 * One page of the thumbnails panel: a small canvas inside a button. pdf.js ships no thumbnail
 * viewer, so each page is rendered here at small scale through the document handle.
 */
@Component({
  selector: 'au-pdf-viewer-thumbnail',
  imports: [HlmButtonImports],
  host: { class: 'block' },
  template: `
    <button
      data-testid="thumbnail"
      type="button"
      class="h-auto w-full flex-col gap-1 p-1.5"
      [attr.aria-current]="active() ? 'page' : null"
      [attr.aria-label]="label()"
      [variant]="active() ? 'secondary' : 'ghost'"
      hlmBtn
      (click)="selected.emit()"
    >
      <canvas
        #canvas
        class="bg-white shadow-sm"
      ></canvas>
      <span class="text-muted-foreground text-xs">{{ pageNumber() }}</span>
    </button>
  `,
})
export class PdfViewerThumbnail {
  readonly document = input.required<PdfDocumentHandle>();
  readonly pageNumber = input.required<number>();
  readonly active = input(false);
  /** Accessible name of the button, already translated by the consumer. */
  readonly label = input.required<string>();

  readonly selected = output<void>();

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');

  constructor() {
    effect((onCleanup) => {
      const document = this.document();
      const pageNumber = this.pageNumber();
      const canvas = this.canvas().nativeElement;

      const abort = new AbortController();
      onCleanup(() => abort.abort());

      // A thumbnail that fails to draw stays blank: a document that cannot be read at all is
      // reported by the main view, which loads it first.
      document.renderThumbnail(pageNumber, canvas, THUMBNAIL_WIDTH, abort.signal).catch(() => {
        // intentionally empty
      });
    });
  }
}
