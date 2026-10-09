import { InjectionToken } from '@angular/core';
import type * as PdfjsCore from 'pdfjs-dist/legacy/build/pdf.mjs';
import type * as PdfjsViewerLayer from 'pdfjs-dist/legacy/web/pdf_viewer.mjs';

/** Where the viewer is, as reported by the library after every page or zoom change. */
export interface PdfViewState {
  /** 1-based page number at the top of the viewport. */
  page: number;
  /** Numeric scale (1 = 100 %). */
  scale: number;
  /** Library scale value: a preset such as `page-width` or a numeric string such as `1.25`. */
  scaleValue: string;
}

/** What `show` needs to put a reopened document back where the user left it. */
export type PdfRestoreState = Pick<PdfViewState, 'page' | 'scaleValue'>;

export interface PdfDocumentHandle {
  /** Identifies the file content, not the URL it was fetched from. */
  readonly fingerprint: string;
  readonly numPages: number;
  /** Draws page `pageNumber` into `canvas`, `width` CSS pixels wide. Aborting stops the render. */
  renderThumbnail(
    pageNumber: number,
    canvas: HTMLCanvasElement,
    width: number,
    signal: AbortSignal,
  ): Promise<void>;
  destroy(): Promise<void>;
}

export interface PdfLoadTask {
  promise: Promise<PdfDocumentHandle>;
  /** Cancels a download in flight; once the document exists it destroys it too. */
  destroy(): Promise<void>;
}

export interface PdfViewerHandle {
  /** Replaces the displayed document. Without `restore`, opens on page 1 fitted to the width. */
  show(document: PdfDocumentHandle, restore: PdfRestoreState | null): void;
  clear(): void;
  goToPage(pageNumber: number): void;
  zoomIn(): void;
  zoomOut(): void;
  destroy(): void;
}

/**
 * The pdf.js-facing half of `au-pdf-viewer`, behind a token so the component's own logic
 * (which document wins, what survives a reload, how pages are navigated) is testable without
 * rendering a canvas.
 */
export interface PdfViewerEngine {
  /** Downloads the whole file once; the URL is never used again after the promise settles. */
  load(src: string): PdfLoadTask;
  createViewer(
    container: HTMLDivElement,
    viewer: HTMLDivElement,
    onChange: (state: PdfViewState) => void,
  ): Promise<PdfViewerHandle>;
}

/** The slice of pdf.js the adapter uses; a test passes a fake that satisfies it. */
export type PdfjsLib = Pick<typeof PdfjsCore, 'getDocument'> &
  Pick<typeof PdfjsViewerLayer, 'EventBus' | 'PDFLinkService' | 'PDFViewer'>;

class PdfjsDocument implements PdfDocumentHandle {
  readonly fingerprint: string;
  readonly numPages: number;

  constructor(readonly proxy: PdfjsCore.PDFDocumentProxy) {
    // A document with no fingerprint must never compare equal to another one.
    this.fingerprint = proxy.fingerprints[0] ?? crypto.randomUUID();
    this.numPages = proxy.numPages;
  }

  async renderThumbnail(
    pageNumber: number,
    canvas: HTMLCanvasElement,
    width: number,
    signal: AbortSignal,
  ): Promise<void> {
    const page = await this.proxy.getPage(pageNumber);
    if (signal.aborted) return;

    const scale = width / page.getViewport({ scale: 1 }).width;
    const viewport = page.getViewport({ scale });
    // Backing store at device resolution, laid out at CSS size: sharp on high-DPI screens.
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.floor(viewport.width * ratio);
    canvas.height = Math.floor(viewport.height * ratio);
    canvas.style.width = `${Math.floor(viewport.width)}px`;
    canvas.style.height = `${Math.floor(viewport.height)}px`;

    const task = page.render({
      canvas,
      viewport,
      transform: ratio === 1 ? undefined : [ratio, 0, 0, ratio, 0, 0],
    });
    const cancel = () => task.cancel();
    signal.addEventListener('abort', cancel, { once: true });
    try {
      await task.promise;
    } catch (error) {
      // A render cancelled on purpose rejects with RenderingCancelledException.
      if (!signal.aborted) throw error;
    } finally {
      signal.removeEventListener('abort', cancel);
    }
  }

  destroy(): Promise<void> {
    // Destroying the loading task is how pdf.js frees the document and its worker-side state.
    return this.proxy.loadingTask.destroy();
  }
}

const DEFAULT_SCALE_VALUE = 'page-width';

/**
 * @param loadLib resolves pdf.js on first use. Injected so the adapter is testable with a fake
 *   module and so the library, a dynamic import, stays out of every consumer of the barrel.
 */
export function createPdfjsEngine(loadLib: () => Promise<PdfjsLib>): PdfViewerEngine {
  return {
    load(src) {
      let cancelled = false;
      let loadingTask: PdfjsCore.PDFDocumentLoadingTask | undefined;

      const promise = (async () => {
        const lib = await loadLib();
        if (cancelled) throw new Error('PDF load cancelled');
        loadingTask = lib.getDocument({ url: src, disableRange: true, disableStream: true });
        return new PdfjsDocument(await loadingTask.promise);
      })();

      return {
        promise,
        async destroy() {
          cancelled = true;
          await loadingTask?.destroy();
        },
      };
    },

    async createViewer(container, viewerElement, onChange) {
      const lib = await loadLib();
      const eventBus = new lib.EventBus();
      const linkService = new lib.PDFLinkService({ eventBus });
      const viewer = new lib.PDFViewer({
        container,
        viewer: viewerElement,
        eventBus,
        linkService,
      });
      linkService.setViewer(viewer);

      const report = () =>
        onChange({
          page: viewer.currentPageNumber,
          scale: viewer.currentScale,
          scaleValue: viewer.currentScaleValue,
        });
      eventBus.on('pagechanging', report);
      eventBus.on('scalechanging', report);

      // `page-width` is computed once: it has to be recomputed when the container is resized.
      const resizeObserver = new ResizeObserver(() => {
        if (Number.isNaN(Number(viewer.currentScaleValue))) {
          viewer.currentScaleValue = viewer.currentScaleValue;
        }
      });
      resizeObserver.observe(container);

      return {
        show(document, restore) {
          if (!(document instanceof PdfjsDocument)) throw new Error('Foreign PDF document');
          // The page count is only known once the pages exist, so scale and page wait for it.
          eventBus.on(
            'pagesinit',
            () => {
              viewer.currentScaleValue = restore?.scaleValue ?? DEFAULT_SCALE_VALUE;
              if (restore) viewer.currentPageNumber = restore.page;
              report();
            },
            { once: true },
          );
          viewer.setDocument(document.proxy);
          linkService.setDocument(document.proxy);
        },
        clear() {
          viewer.setDocument(null);
          linkService.setDocument(null);
        },
        goToPage(pageNumber) {
          viewer.currentPageNumber = pageNumber;
        },
        zoomIn: () => viewer.increaseScale(),
        zoomOut: () => viewer.decreaseScale(),
        destroy() {
          resizeObserver.disconnect();
          viewer.setDocument(null);
          linkService.setDocument(null);
        },
      };
    },
  };
}

/** Where `angular.json` copies pdf.js's viewer stylesheet, its images and the worker. */
const ASSETS_PATH = 'pdfjs';

const assetUrl = (file: string) => new URL(`${ASSETS_PATH}/${file}`, document.baseURI).href;

/**
 * The viewer layer needs its own stylesheet (page, text layer, annotation layer). It is added on
 * first use instead of being listed in `angular.json` `styles`, which would load ~170 KB on
 * every screen of the application, and it cannot be a component style because the file's
 * relative `url(images/...)` references only resolve beside the copied original.
 */
function ensureViewerStylesheet(): void {
  const href = assetUrl('pdf_viewer.css');
  if (document.querySelector(`link[rel="stylesheet"][href="${href}"]`)) return;

  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = href;
  document.head.append(link);
}

let pdfjs: Promise<PdfjsLib> | null = null;

/**
 * pdf.js is imported dynamically, never statically: the component sits in the `@aurora` barrel,
 * and a static import would pull ~1 MB of library into every consumer of the barrel instead of
 * its own lazy chunk. The viewer layer reads `globalThis.pdfjsLib`, which the core module sets
 * when it evaluates, so the core import has to finish first.
 */
function loadPdfjs(): Promise<PdfjsLib> {
  pdfjs ??= (async () => {
    ensureViewerStylesheet();
    const core = await import('pdfjs-dist/legacy/build/pdf.mjs');
    // `new URL('pdfjs-dist/...', import.meta.url)` is NOT rewritten by the application builder
    // (measured: it ships verbatim and the worker file is never emitted), hence the asset copy.
    core.GlobalWorkerOptions.workerSrc = assetUrl('pdf.worker.min.mjs');
    const viewer = await import('pdfjs-dist/legacy/web/pdf_viewer.mjs');
    return {
      getDocument: core.getDocument,
      EventBus: viewer.EventBus,
      PDFLinkService: viewer.PDFLinkService,
      PDFViewer: viewer.PDFViewer,
    };
  })().catch((error) => {
    // A failed load (a stale lazy chunk after a deploy) must not poison every later attempt.
    pdfjs = null;
    throw error;
  });
  return pdfjs;
}

export const PDF_VIEWER_ENGINE = new InjectionToken<PdfViewerEngine>('PDF_VIEWER_ENGINE', {
  providedIn: 'root',
  factory: () => createPdfjsEngine(loadPdfjs),
});
