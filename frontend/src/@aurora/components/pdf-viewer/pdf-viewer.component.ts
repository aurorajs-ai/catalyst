import {
  booleanAttribute,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
  type ElementRef,
} from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideChevronLeft,
  lucideChevronRight,
  lucideFileWarning,
  lucideZoomIn,
  lucideZoomOut,
} from '@ng-icons/lucide';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmButtonGroupImports } from '@spartan-ng/helm/button-group';
import { HlmScrollAreaImports } from '@spartan-ng/helm/scroll-area';
import { HlmSeparatorImports } from '@spartan-ng/helm/separator';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { NgScrollbar } from 'ngx-scrollbar';
import { PdfViewerThumbnail } from './pdf-viewer-thumbnail.component';
import {
  PDF_VIEWER_ENGINE,
  type PdfDocumentHandle,
  type PdfLoadTask,
  type PdfViewerHandle,
  type PdfViewState,
} from './pdf-viewer.engine';

type PdfViewerStatus = 'loading' | 'ready' | 'error';

/** What a load needs to know about the world moving on while it was in flight. */
interface LoadTicket {
  /** `src` changed (or the component died) after this load started. */
  superseded: boolean;
  /** The download finished: from here on the document, not the task, is what must be freed. */
  settled: boolean;
}

/**
 * Reads a PDF from a URL: main page view, thumbnails panel, previous/next page and zoom.
 *
 * The component knows nothing about what the file is. It downloads the whole file once, so a
 * short-lived signed URL is used a single time and never again. When `src` changes it compares
 * the new file's fingerprint with the one on screen: the same file behind a renewed URL keeps the
 * reader's page and zoom, a different file opens on page 1 fitted to the width.
 *
 * Content projected into the component goes at the right end of the toolbar, for actions that
 * belong to the host (for example, open the file in a new tab).
 *
 * pdf.js is loaded lazily the first time the component is created (see `PDF_VIEWER_ENGINE`).
 * The host must be given a height: the viewer fills it and scrolls inside.
 */
@Component({
  selector: 'au-pdf-viewer',
  imports: [
    HlmAlertImports,
    HlmButtonImports,
    HlmButtonGroupImports,
    HlmScrollAreaImports,
    HlmSeparatorImports,
    HlmSpinnerImports,
    NgIcon,
    NgScrollbar,
    PdfViewerThumbnail,
    TranslocoDirective,
  ],
  providers: [
    provideIcons({
      lucideChevronLeft,
      lucideChevronRight,
      lucideFileWarning,
      lucideZoomIn,
      lucideZoomOut,
    }),
  ],
  host: { class: 'block h-full min-h-0' },
  template: `
    <div
      class="bg-background flex h-full min-h-0 flex-col overflow-hidden"
      [class.border]="!borderless()"
      [class.rounded-md]="!borderless()"
    >
      <div
        *transloco="let t"
        data-testid="toolbar"
        class="flex flex-wrap items-center gap-2 border-b p-2"
      >
        <div hlmButtonGroup>
          <button
            data-testid="previous-page"
            type="button"
            [attr.aria-label]="t('PdfViewer.PreviousPage')"
            [disabled]="!canGoPrevious()"
            variant="outline"
            size="icon-sm"
            hlmBtn
            (click)="goToPage(page() - 1)"
          >
            <ng-icon name="lucideChevronLeft" />
          </button>
          <span
            data-testid="page-indicator"
            class="tabular-nums"
            hlmButtonGroupText
          >
            {{ page() }} / {{ numPages() }}
          </span>
          <button
            data-testid="next-page"
            type="button"
            [attr.aria-label]="t('PdfViewer.NextPage')"
            [disabled]="!canGoNext()"
            variant="outline"
            size="icon-sm"
            hlmBtn
            (click)="goToPage(page() + 1)"
          >
            <ng-icon name="lucideChevronRight" />
          </button>
        </div>
        <hlm-separator
          class="h-6"
          orientation="vertical"
        />
        <div hlmButtonGroup>
          <button
            data-testid="zoom-out"
            type="button"
            [attr.aria-label]="t('PdfViewer.ZoomOut')"
            [disabled]="status() !== 'ready'"
            variant="outline"
            size="icon-sm"
            hlmBtn
            (click)="zoomOut()"
          >
            <ng-icon name="lucideZoomOut" />
          </button>
          <span
            data-testid="zoom-level"
            class="min-w-14 justify-center tabular-nums"
            hlmButtonGroupText
          >
            {{ zoomPercent() }}%
          </span>
          <button
            data-testid="zoom-in"
            type="button"
            [attr.aria-label]="t('PdfViewer.ZoomIn')"
            [disabled]="status() !== 'ready'"
            variant="outline"
            size="icon-sm"
            hlmBtn
            (click)="zoomIn()"
          >
            <ng-icon name="lucideZoomIn" />
          </button>
        </div>
        <div class="ml-auto flex items-center gap-2">
          <ng-content />
        </div>
      </div>

      <div class="flex min-h-0 flex-1">
        @if (document(); as currentDocument) {
          @if (showThumbnails()) {
            <ng-scrollbar
              *transloco="let t"
              role="region"
              class="h-full w-36 shrink-0 border-r"
              [attr.aria-label]="t('PdfViewer.Thumbnails')"
              orientation="vertical"
              hlm
            >
              <div class="flex flex-col gap-1 p-2">
                @for (pageNumber of pageNumbers(); track pageNumber) {
                  <au-pdf-viewer-thumbnail
                    [active]="pageNumber === page()"
                    [document]="currentDocument"
                    [label]="t('PdfViewer.GoToPage', { page: pageNumber })"
                    [pageNumber]="pageNumber"
                    (selected)="goToPage(pageNumber)"
                  />
                }
              </div>
            </ng-scrollbar>
          }
        }

        <div class="relative min-w-0 flex-1">
          <!-- pdf.js needs an absolutely positioned scroll container with the viewer inside; no
               Helm primitive offers that contract, so this one is hand-made on purpose. -->
          <div
            #scroller
            class="bg-muted absolute inset-0 overflow-auto"
          >
            <div
              #pages
              class="pdfViewer"
            ></div>
          </div>

          <div
            *transloco="let t"
            class="contents"
          >
            @if (status() === 'loading') {
              <div
                data-testid="loading"
                class="bg-background/70 absolute inset-0 flex items-center justify-center"
              >
                <hlm-spinner
                  class="text-2xl"
                  [aria-label]="t('PdfViewer.Loading')"
                />
              </div>
            }
            @if (status() === 'error') {
              <div
                data-testid="error"
                class="bg-background absolute inset-0 flex items-center justify-center p-4"
              >
                <div
                  class="max-w-sm"
                  variant="destructive"
                  hlmAlert
                >
                  <ng-icon name="lucideFileWarning" />
                  <span hlmAlertTitle>{{ t('PdfViewer.LoadError') }}</span>
                </div>
              </div>
            }
          </div>
        </div>
      </div>
    </div>
  `,
})
export class PdfViewer {
  // injections
  private readonly engine = inject(PDF_VIEWER_ENGINE);

  // inputs
  /** URL of the PDF. Fetched once in full; it may expire as soon as the document is on screen. */
  readonly src = input.required<string>();
  /** Hides the thumbnail column when the document has one page, leaving the page the whole width. */
  readonly hideSinglePageThumbnails = input(false, { transform: booleanAttribute });
  /** Drops the viewer's own rounded border, for a host that already frames it. */
  readonly borderless = input(false, { transform: booleanAttribute });

  // signals
  protected readonly status = signal<PdfViewerStatus>('loading');
  protected readonly document = signal<PdfDocumentHandle | null>(null);
  private readonly viewer = signal<PdfViewerHandle | null>(null);
  private readonly viewState = signal<PdfViewState | null>(null);

  protected readonly page = computed(() => this.viewState()?.page ?? 1);
  protected readonly numPages = computed(() => this.document()?.numPages ?? 0);
  protected readonly showThumbnails = computed(
    () => !this.hideSinglePageThumbnails() || this.numPages() > 1,
  );
  protected readonly zoomPercent = computed(() => Math.round((this.viewState()?.scale ?? 1) * 100));
  protected readonly canGoPrevious = computed(() => this.status() === 'ready' && this.page() > 1);
  protected readonly canGoNext = computed(
    () => this.status() === 'ready' && this.page() < this.numPages(),
  );
  protected readonly pageNumbers = computed(() =>
    Array.from({ length: this.numPages() }, (_, index) => index + 1),
  );

  private readonly scrollerRef = viewChild.required<ElementRef<HTMLDivElement>>('scroller');
  private readonly pagesRef = viewChild.required<ElementRef<HTMLDivElement>>('pages');
  private viewerPromise: Promise<PdfViewerHandle> | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      void this.document()?.destroy();
      this.viewer()?.destroy();
    });

    effect((onCleanup) => {
      const task = this.engine.load(this.src());
      const ticket: LoadTicket = { superseded: false, settled: false };
      onCleanup(() => {
        ticket.superseded = true;
        // Once settled the document belongs to `document()`, which the next load replaces.
        if (!ticket.settled) void task.destroy();
      });
      untracked(() => {
        this.status.set('loading');
        void this.open(task, ticket);
      });
    });
  }

  protected goToPage(pageNumber: number): void {
    this.viewer()?.goToPage(pageNumber);
  }

  protected zoomIn(): void {
    this.viewer()?.zoomIn();
  }

  protected zoomOut(): void {
    this.viewer()?.zoomOut();
  }

  private async open(task: PdfLoadTask, ticket: LoadTicket): Promise<void> {
    try {
      const next = await task.promise;
      ticket.settled = true;

      const viewer = await this.ensureViewer();
      // Checked after the last await: a load that was superseded meanwhile must not reach the
      // screen, and its document, already out of the task's hands, is freed here.
      if (ticket.superseded) return void next.destroy();

      const previous = this.document();
      // The fingerprint identifies the file, so a renewed signed URL for the same file keeps
      // the reader where they were while another file starts over.
      const current = this.viewState();
      const restore =
        previous?.fingerprint === next.fingerprint && current
          ? { page: current.page, scaleValue: current.scaleValue }
          : null;

      viewer.show(next, restore);
      this.document.set(next);
      this.status.set('ready');
      void previous?.destroy();
    } catch {
      if (ticket.superseded) return;
      this.showError();
    }
  }

  private ensureViewer(): Promise<PdfViewerHandle> {
    this.viewerPromise ??= this.engine
      .createViewer(this.scrollerRef().nativeElement, this.pagesRef().nativeElement, (state) =>
        this.viewState.set(state),
      )
      .then((handle) => {
        this.viewer.set(handle);
        return handle;
      });
    return this.viewerPromise;
  }

  /** The previous file is no longer what `src` points at: it must not stay on screen. */
  private showError(): void {
    this.viewer()?.clear();
    void this.document()?.destroy();
    this.document.set(null);
    this.viewState.set(null);
    this.status.set('error');
  }
}
