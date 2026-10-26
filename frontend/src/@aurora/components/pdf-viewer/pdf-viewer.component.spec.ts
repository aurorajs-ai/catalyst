/**
 * Specs for `au-pdf-viewer`.
 *
 * pdf.js sits behind `PDF_VIEWER_ENGINE`, so these specs drive the component through a fake
 * engine: they prove what the component decides (which load wins, what survives a reload, how it
 * navigates), not what pdf.js draws. The pdf.js adapter itself is covered in
 * `pdf-viewer.engine.spec.ts`.
 */
import '@angular/compiler';
import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { PdfViewer } from './pdf-viewer.component';
import {
  PDF_VIEWER_ENGINE,
  type PdfDocumentHandle,
  type PdfLoadTask,
  type PdfRestoreState,
  type PdfViewerEngine,
  type PdfViewerHandle,
  type PdfViewState,
} from './pdf-viewer.engine';

interface PendingLoad {
  src: string;
  task: PdfLoadTask & { destroy: ReturnType<typeof vi.fn> };
  resolve(document: PdfDocumentHandle): void;
  reject(error: unknown): void;
}

function makeDocument(fingerprint: string, numPages = 5) {
  return {
    fingerprint,
    numPages,
    renderThumbnail: vi.fn().mockResolvedValue(undefined),
    destroy: vi.fn().mockResolvedValue(undefined),
  } satisfies PdfDocumentHandle;
}

function makeEngine() {
  const loads: PendingLoad[] = [];
  const viewer = {
    show: vi.fn<(document: PdfDocumentHandle, restore: PdfRestoreState | null) => void>(),
    clear: vi.fn(),
    goToPage: vi.fn<(pageNumber: number) => void>(),
    zoomIn: vi.fn(),
    zoomOut: vi.fn(),
    destroy: vi.fn(),
  } satisfies PdfViewerHandle;
  let report: (state: PdfViewState) => void = () => undefined;

  const engine: PdfViewerEngine = {
    load: vi.fn((src: string) => {
      let resolve!: PendingLoad['resolve'];
      let reject!: PendingLoad['reject'];
      const promise = new Promise<PdfDocumentHandle>((res, rej) => {
        resolve = res;
        reject = rej;
      });
      const task = { promise, destroy: vi.fn().mockResolvedValue(undefined) };
      loads.push({ src, task, resolve, reject });
      return task;
    }),
    createViewer: vi.fn(async (_container, _viewer, onChange) => {
      report = onChange;
      return viewer;
    }),
  };

  return { engine, loads, viewer, report: (state: PdfViewState) => report(state) };
}

/** Lets the component's promise chains (load, viewer creation) finish, then renders. */
const settle = async (fixture: ComponentFixture<PdfViewer>) => {
  await new Promise<void>((resolve) => setTimeout(resolve));
  await fixture.whenStable();
  fixture.detectChanges();
};

async function render(src = 'https://files.test/a.pdf') {
  const fake = makeEngine();
  TestBed.configureTestingModule({
    imports: [
      TranslocoTestingModule.forRoot({
        langs: {
          es: {
            PdfViewer: {
              Loading: 'Cargando documento',
              LoadError: 'No se pudo cargar el documento',
              PreviousPage: 'Página anterior',
              NextPage: 'Página siguiente',
              ZoomIn: 'Acercar',
              ZoomOut: 'Alejar',
              Thumbnails: 'Miniaturas',
              GoToPage: 'Ir a la página {{page}}',
            },
          },
        },
        translocoConfig: { defaultLang: 'es', availableLangs: ['es'] },
        preloadLangs: true,
      }),
    ],
    providers: [{ provide: PDF_VIEWER_ENGINE, useValue: fake.engine }],
  });
  const fixture = TestBed.createComponent(PdfViewer);
  fixture.componentRef.setInput('src', src);
  fixture.detectChanges();
  await settle(fixture);
  return { fixture, ...fake };
}

const el = (fixture: ComponentFixture<PdfViewer>, testId: string) =>
  fixture.nativeElement.querySelector(`[data-testid="${testId}"]`) as HTMLElement | null;

const click = async (fixture: ComponentFixture<PdfViewer>, testId: string) => {
  el(fixture, testId)?.click();
  await settle(fixture);
};

const state = (page: number, scale = 1, scaleValue = 'page-width'): PdfViewState => ({
  page,
  scale,
  scaleValue,
});

describe('PdfViewer', () => {
  describe('loading', () => {
    it('asks the engine to load the given src exactly once', async () => {
      const { engine, loads } = await render('https://files.test/a.pdf');

      expect(engine.load).toHaveBeenCalledTimes(1);
      expect(loads[0].src).toBe('https://files.test/a.pdf');
    });

    it('shows the loading state until the document arrives, then hands it to the viewer', async () => {
      const { fixture, loads, viewer } = await render();
      expect(el(fixture, 'loading')).not.toBeNull();
      expect(el(fixture, 'error')).toBeNull();

      const document = makeDocument('fp-a');
      loads[0].resolve(document);
      await settle(fixture);

      expect(el(fixture, 'loading')).toBeNull();
      expect(viewer.show).toHaveBeenCalledWith(document, null);
    });

    it('shows a translated error state, and no crash, when the load is rejected', async () => {
      const { fixture, loads, viewer } = await render();

      loads[0].reject(new Error('InvalidPDFException'));
      await settle(fixture);

      expect(el(fixture, 'error')?.textContent).toContain('No se pudo cargar el documento');
      expect(el(fixture, 'loading')).toBeNull();
      expect(viewer.show).not.toHaveBeenCalled();
    });
  });

  describe('changing src', () => {
    async function openFirst() {
      const ctx = await render('https://files.test/a.pdf');
      const first = makeDocument('fp-a');
      ctx.loads[0].resolve(first);
      await settle(ctx.fixture);
      return { ...ctx, first };
    }

    it('restores page and zoom when the new document has the same fingerprint', async () => {
      const { fixture, loads, viewer, report, first } = await openFirst();
      report(state(3, 1.5, '1.5'));
      await settle(fixture);

      fixture.componentRef.setInput('src', 'https://files.test/a-renewed-signature.pdf');
      await settle(fixture);
      const second = makeDocument('fp-a');
      loads[1].resolve(second);
      await settle(fixture);

      expect(viewer.show).toHaveBeenLastCalledWith(second, { page: 3, scaleValue: '1.5' });
      expect(first.destroy).toHaveBeenCalled();
    });

    it('starts over at page 1 and default zoom when the fingerprint differs', async () => {
      const { fixture, loads, viewer, report, first } = await openFirst();
      report(state(3, 1.5, '1.5'));
      await settle(fixture);

      fixture.componentRef.setInput('src', 'https://files.test/b.pdf');
      await settle(fixture);
      const second = makeDocument('fp-b');
      loads[1].resolve(second);
      await settle(fixture);

      expect(viewer.show).toHaveBeenLastCalledWith(second, null);
      expect(first.destroy).toHaveBeenCalled();
    });

    it('cancels the download in flight when src changes before it arrives', async () => {
      const { fixture, loads } = await render('https://files.test/a.pdf');

      fixture.componentRef.setInput('src', 'https://files.test/b.pdf');
      await settle(fixture);

      expect(loads[0].task.destroy).toHaveBeenCalled();
      expect(loads[1].task.destroy).not.toHaveBeenCalled();
    });

    it('never lets a stale load win when src changes twice quickly', async () => {
      const { fixture, loads, viewer } = await render('https://files.test/a.pdf');
      fixture.componentRef.setInput('src', 'https://files.test/b.pdf');
      await settle(fixture);

      // The first request answers late, after the second one was issued.
      const stale = makeDocument('fp-a');
      const fresh = makeDocument('fp-b');
      loads[1].resolve(fresh);
      await settle(fixture);
      loads[0].resolve(stale);
      await settle(fixture);

      expect(viewer.show).toHaveBeenCalledTimes(1);
      expect(viewer.show).toHaveBeenCalledWith(fresh, null);
      expect(stale.destroy).toHaveBeenCalled();
      expect(fresh.destroy).not.toHaveBeenCalled();
    });

    it('does not show an error for a stale load that fails after being superseded', async () => {
      const { fixture, loads } = await render('https://files.test/a.pdf');
      fixture.componentRef.setInput('src', 'https://files.test/b.pdf');
      await settle(fixture);
      loads[1].resolve(makeDocument('fp-b'));
      await settle(fixture);

      loads[0].reject(new Error('cancelled'));
      await settle(fixture);

      expect(el(fixture, 'error')).toBeNull();
    });
  });

  describe('pagination', () => {
    async function openDocument(numPages = 5) {
      const ctx = await render();
      ctx.loads[0].resolve(makeDocument('fp-a', numPages));
      await settle(ctx.fixture);
      ctx.report(state(1));
      await settle(ctx.fixture);
      return ctx;
    }

    it('shows the current page out of the total', async () => {
      const { fixture, report } = await openDocument(5);
      report(state(2));
      await settle(fixture);

      expect(el(fixture, 'page-indicator')?.textContent?.replace(/\s+/g, '')).toBe('2/5');
    });

    it('goes to the next and previous page', async () => {
      const { fixture, viewer, report } = await openDocument(5);
      report(state(2));
      await settle(fixture);

      await click(fixture, 'next-page');
      expect(viewer.goToPage).toHaveBeenLastCalledWith(3);
      await click(fixture, 'previous-page');
      expect(viewer.goToPage).toHaveBeenLastCalledWith(1);
    });

    it('disables previous on the first page and next on the last', async () => {
      const { fixture, report } = await openDocument(3);
      expect((el(fixture, 'previous-page') as HTMLButtonElement).disabled).toBe(true);
      expect((el(fixture, 'next-page') as HTMLButtonElement).disabled).toBe(false);

      report(state(3));
      await settle(fixture);
      expect((el(fixture, 'previous-page') as HTMLButtonElement).disabled).toBe(false);
      expect((el(fixture, 'next-page') as HTMLButtonElement).disabled).toBe(true);
    });
  });

  describe('zoom', () => {
    it('zooms through the viewer and shows the resulting percentage', async () => {
      const { fixture, loads, viewer, report } = await render();
      loads[0].resolve(makeDocument('fp-a'));
      await settle(fixture);

      await click(fixture, 'zoom-in');
      await click(fixture, 'zoom-out');
      expect(viewer.zoomIn).toHaveBeenCalledTimes(1);
      expect(viewer.zoomOut).toHaveBeenCalledTimes(1);

      report(state(1, 1.25, '1.25'));
      await settle(fixture);
      expect(el(fixture, 'zoom-level')?.textContent?.trim()).toBe('125%');
    });
  });

  describe('thumbnails', () => {
    async function openDocument() {
      const ctx = await render();
      const document = makeDocument('fp-a', 3);
      ctx.loads[0].resolve(document);
      await settle(ctx.fixture);
      ctx.report(state(2));
      await settle(ctx.fixture);
      return { ...ctx, document };
    }

    it('renders one thumbnail per page', async () => {
      const { fixture, document } = await openDocument();

      expect(fixture.nativeElement.querySelectorAll('[data-testid="thumbnail"]').length).toBe(3);
      expect(document.renderThumbnail).toHaveBeenCalledTimes(3);
    });

    it('keeps the thumbnail list for a single-page document by default', async () => {
      const ctx = await render();
      const document = makeDocument('fp-a', 1);
      ctx.loads[0].resolve(document);
      await settle(ctx.fixture);

      expect(ctx.fixture.nativeElement.querySelector('[aria-label="Miniaturas"]')).not.toBeNull();
      expect(document.renderThumbnail).toHaveBeenCalledTimes(1);
    });

    it('hides the thumbnail list for a single-page document when hideSinglePageThumbnails is set', async () => {
      const ctx = await render();
      ctx.fixture.componentRef.setInput('hideSinglePageThumbnails', true);
      const document = makeDocument('fp-a', 1);
      ctx.loads[0].resolve(document);
      await settle(ctx.fixture);

      expect(ctx.fixture.nativeElement.querySelector('[aria-label="Miniaturas"]')).toBeNull();
      expect(document.renderThumbnail).not.toHaveBeenCalled();
    });

    it('keeps the thumbnail list for a multi-page document when hideSinglePageThumbnails is set', async () => {
      const ctx = await render();
      ctx.fixture.componentRef.setInput('hideSinglePageThumbnails', true);
      ctx.loads[0].resolve(makeDocument('fp-a', 3));
      await settle(ctx.fixture);

      expect(ctx.fixture.nativeElement.querySelectorAll('[data-testid="thumbnail"]').length).toBe(
        3,
      );
    });

    it('names the thumbnail list on an element whose role accepts a name', async () => {
      const { fixture } = await openDocument();

      const labelled = fixture.nativeElement.querySelector(
        '[aria-label="Miniaturas"]',
      ) as HTMLElement;
      expect(labelled.getAttribute('role')).toBe('region');
    });

    it('goes to the page of the thumbnail that is clicked', async () => {
      const { fixture, viewer } = await openDocument();

      const third = fixture.nativeElement.querySelectorAll('[data-testid="thumbnail"]')[2];
      third.click();
      await settle(fixture);

      expect(viewer.goToPage).toHaveBeenCalledWith(3);
    });

    it('highlights only the current page', async () => {
      const { fixture } = await openDocument();

      const thumbnails = [
        ...fixture.nativeElement.querySelectorAll('[data-testid="thumbnail"]'),
      ] as HTMLElement[];
      expect(thumbnails.map((t) => t.getAttribute('aria-current'))).toEqual([null, 'page', null]);
    });
  });

  describe('frame', () => {
    const frame = (fixture: ComponentFixture<PdfViewer>) =>
      el(fixture, 'toolbar')!.parentElement as HTMLElement;

    it('draws its own rounded border by default', async () => {
      const { fixture } = await render();

      expect(frame(fixture).classList).toContain('border');
      expect(frame(fixture).classList).toContain('rounded-md');
    });

    it('drops its own border when borderless is set, so the container frames it', async () => {
      const { fixture } = await render();
      fixture.componentRef.setInput('borderless', true);
      fixture.detectChanges();

      expect(frame(fixture).classList).not.toContain('border');
      expect(frame(fixture).classList).not.toContain('rounded-md');
    });
  });

  describe('toolbar', () => {
    @Component({
      imports: [PdfViewer],
      template: `
        <au-pdf-viewer src="https://files.test/a.pdf">
          <a
            data-testid="projected-action"
            href="https://files.test/a.pdf"
          >
            Open
          </a>
        </au-pdf-viewer>
      `,
    })
    class HostWithToolbarAction {}

    it('places the content it is given at the end of the toolbar', async () => {
      TestBed.configureTestingModule({
        imports: [
          HostWithToolbarAction,
          TranslocoTestingModule.forRoot({
            langs: { es: { PdfViewer: {} } },
            translocoConfig: { defaultLang: 'es', availableLangs: ['es'] },
            preloadLangs: true,
          }),
        ],
        providers: [{ provide: PDF_VIEWER_ENGINE, useValue: makeEngine().engine }],
      });
      const fixture = TestBed.createComponent(HostWithToolbarAction);
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      const toolbar = fixture.nativeElement.querySelector('[data-testid="toolbar"]') as HTMLElement;
      const action = toolbar.querySelector('[data-testid="projected-action"]');
      expect(action).not.toBeNull();
      expect(toolbar.lastElementChild?.contains(action)).toBe(true);
    });
  });
});
