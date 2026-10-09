/**
 * Specs for the pdf.js adapter behind `au-pdf-viewer`.
 *
 * The library is injected into `createPdfjsEngine` as a function, so a fake module stands in for
 * pdf.js here: these specs prove how the adapter calls it, not what it renders.
 */
import { createPdfjsEngine, type PdfjsLib } from './pdf-viewer.engine';

function makeLib(fingerprints: (string | null)[] = ['fp-1'], numPages = 4) {
  const loadingTask = {
    promise: undefined as unknown as Promise<unknown>,
    destroy: vi.fn().mockResolvedValue(undefined),
  };
  const proxy = { numPages, fingerprints, getPage: vi.fn(), loadingTask };
  loadingTask.promise = Promise.resolve(proxy);
  const getDocument = vi.fn().mockReturnValue(loadingTask);
  const lib = { getDocument } as unknown as PdfjsLib;
  return { lib, getDocument, loadingTask, proxy };
}

describe('createPdfjsEngine', () => {
  it('downloads the whole file in one request: ranges and streaming disabled', async () => {
    const { lib, getDocument } = makeLib();
    const engine = createPdfjsEngine(() => Promise.resolve(lib));

    await engine.load('https://files.test/a.pdf').promise;

    // A signed URL expires; with range/stream on, pdf.js would keep requesting against it.
    expect(getDocument).toHaveBeenCalledTimes(1);
    expect(getDocument).toHaveBeenCalledWith({
      url: 'https://files.test/a.pdf',
      disableRange: true,
      disableStream: true,
    });
  });

  it('exposes the first fingerprint and the page count of the loaded document', async () => {
    const { lib } = makeLib(['fp-abc', 'fp-second'], 7);
    const engine = createPdfjsEngine(() => Promise.resolve(lib));

    const document = await engine.load('https://files.test/a.pdf').promise;

    expect(document.fingerprint).toBe('fp-abc');
    expect(document.numPages).toBe(7);
  });

  it('gives a document without fingerprint a unique identity, so it is never mistaken for another', async () => {
    const first = await createPdfjsEngine(() => Promise.resolve(makeLib([null]).lib)).load('a')
      .promise;
    const second = await createPdfjsEngine(() => Promise.resolve(makeLib([null]).lib)).load('b')
      .promise;

    expect(first.fingerprint).not.toBe(second.fingerprint);
  });

  it('destroys the loading task, which also frees the document, when the load is cancelled', async () => {
    const { lib, loadingTask } = makeLib();
    const engine = createPdfjsEngine(() => Promise.resolve(lib));

    const task = engine.load('https://files.test/a.pdf');
    await task.promise;
    await task.destroy();

    expect(loadingTask.destroy).toHaveBeenCalledTimes(1);
  });

  it('frees the document by destroying its loading task', async () => {
    const { lib, loadingTask } = makeLib();
    const engine = createPdfjsEngine(() => Promise.resolve(lib));

    const document = await engine.load('https://files.test/a.pdf').promise;
    await document.destroy();

    expect(loadingTask.destroy).toHaveBeenCalledTimes(1);
  });

  it('never requests the file when it is cancelled before the library finished loading', async () => {
    const { lib, getDocument } = makeLib();
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    const engine = createPdfjsEngine(async () => {
      await gate;
      return lib;
    });

    const task = engine.load('https://files.test/a.pdf');
    const rejected = expect(task.promise).rejects.toThrow();
    await task.destroy();
    release();

    await rejected;
    expect(getDocument).not.toHaveBeenCalled();
  });

  describe('viewer', () => {
    type Listener = (...args: unknown[]) => void;

    /** Fakes of the three pdf.js classes the viewer uses, observable where the adapter writes. */
    function makeViewerLib() {
      const base = makeLib();
      const listeners = new Map<string, { fn: Listener; once: boolean }[]>();
      const scaleAssignments: string[] = [];
      const viewer = {
        currentPageNumber: 1,
        currentScale: 1,
        scaleValue: 'auto',
        get currentScaleValue() {
          return this.scaleValue;
        },
        set currentScaleValue(value: string) {
          scaleAssignments.push(value);
          this.scaleValue = value;
        },
        setDocument: vi.fn(),
        increaseScale: vi.fn(),
        decreaseScale: vi.fn(),
      };
      const linkService = { setViewer: vi.fn(), setDocument: vi.fn() };

      class FakeEventBus {
        on(name: string, fn: Listener, options?: { once?: boolean }) {
          const entries = listeners.get(name) ?? [];
          entries.push({ fn, once: options?.once === true });
          listeners.set(name, entries);
        }
      }
      const emit = (name: string) => {
        const entries = listeners.get(name) ?? [];
        listeners.set(
          name,
          entries.filter((entry) => !entry.once),
        );
        entries.forEach((entry) => entry.fn());
      };

      const lib = {
        ...base.lib,
        EventBus: FakeEventBus,
        PDFLinkService: class {
          constructor() {
            return linkService;
          }
        },
        PDFViewer: class {
          constructor() {
            return viewer;
          }
        },
      } as unknown as PdfjsLib;
      return { ...base, lib, viewer, linkService, emit, scaleAssignments };
    }

    let resizeCallbacks: (() => void)[];
    let disconnect: ReturnType<typeof vi.fn>;

    beforeEach(() => {
      resizeCallbacks = [];
      disconnect = vi.fn();
      vi.stubGlobal(
        'ResizeObserver',
        class {
          constructor(callback: () => void) {
            resizeCallbacks.push(callback);
          }
          observe() {}
          disconnect = disconnect;
        },
      );
    });

    afterEach(() => vi.unstubAllGlobals());

    async function openViewer() {
      const ctx = makeViewerLib();
      const engine = createPdfjsEngine(() => Promise.resolve(ctx.lib));
      const onChange = vi.fn();
      const handle = await engine.createViewer(
        document.createElement('div'),
        document.createElement('div'),
        onChange,
      );
      const pdf = await engine.load('https://files.test/a.pdf').promise;
      return { ...ctx, handle, pdf, onChange };
    }

    it('restores page and zoom once the pages exist, not before', async () => {
      const { handle, pdf, viewer, emit, scaleAssignments } = await openViewer();

      handle.show(pdf, { page: 3, scaleValue: '1.5' });
      expect(scaleAssignments).toEqual([]);
      expect(viewer.currentPageNumber).toBe(1);

      emit('pagesinit');

      expect(viewer.currentScaleValue).toBe('1.5');
      expect(viewer.currentPageNumber).toBe(3);
    });

    it('opens on page 1 fitted to the width when there is nothing to restore', async () => {
      const { handle, pdf, viewer, emit } = await openViewer();

      handle.show(pdf, null);
      emit('pagesinit');

      expect(viewer.currentScaleValue).toBe('page-width');
      expect(viewer.currentPageNumber).toBe(1);
    });

    it('hands the document to the viewer and to the link service', async () => {
      const { handle, pdf, viewer, linkService, proxy } = await openViewer();

      handle.show(pdf, null);

      expect(viewer.setDocument).toHaveBeenCalledWith(proxy);
      expect(linkService.setDocument).toHaveBeenCalledWith(proxy);
    });

    it('applies the restore of one show only, not again on a later pagesinit', async () => {
      const { handle, pdf, viewer, emit } = await openViewer();

      handle.show(pdf, { page: 3, scaleValue: '1.5' });
      emit('pagesinit');
      viewer.currentPageNumber = 2;
      emit('pagesinit');

      expect(viewer.currentPageNumber).toBe(2);
    });

    it('reports the state after restoring it', async () => {
      const { handle, pdf, viewer, emit, onChange } = await openViewer();
      viewer.currentScale = 1.5;

      handle.show(pdf, { page: 3, scaleValue: '1.5' });
      emit('pagesinit');

      expect(onChange).toHaveBeenLastCalledWith({ page: 3, scale: 1.5, scaleValue: '1.5' });
    });

    it('refits a width-based zoom when the container is resized', async () => {
      const { handle, pdf, emit, scaleAssignments } = await openViewer();
      handle.show(pdf, null);
      emit('pagesinit');
      scaleAssignments.length = 0;

      resizeCallbacks.forEach((callback) => callback());

      expect(scaleAssignments).toEqual(['page-width']);
    });

    it('never overwrites a zoom the user chose when the container is resized', async () => {
      const { handle, pdf, emit, scaleAssignments } = await openViewer();
      handle.show(pdf, { page: 1, scaleValue: '1.25' });
      emit('pagesinit');
      scaleAssignments.length = 0;

      resizeCallbacks.forEach((callback) => callback());

      expect(scaleAssignments).toEqual([]);
    });

    it('stops observing the container when destroyed', async () => {
      const { handle } = await openViewer();

      handle.destroy();

      expect(disconnect).toHaveBeenCalledTimes(1);
    });
  });

  describe('thumbnails', () => {
    function makeRenderingLib() {
      const base = makeLib();
      const renderTask = { promise: Promise.resolve(), cancel: vi.fn() };
      const page = {
        getViewport: vi.fn(({ scale }: { scale: number }) => ({
          width: 600 * scale,
          height: 800 * scale,
        })),
        render: vi.fn().mockReturnValue(renderTask),
      };
      base.proxy.getPage.mockResolvedValue(page);
      return { ...base, page, renderTask };
    }

    async function openDocument(lib: PdfjsLib) {
      return createPdfjsEngine(() => Promise.resolve(lib)).load('https://files.test/a.pdf').promise;
    }

    it('draws the page scaled to the requested width', async () => {
      const { lib, page } = makeRenderingLib();
      const pdf = await openDocument(lib);
      const canvas = document.createElement('canvas');

      await pdf.renderThumbnail(2, canvas, 120, new AbortController().signal);

      expect(page.render).toHaveBeenCalledTimes(1);
      expect(canvas.style.width).toBe('120px');
      expect(canvas.style.height).toBe('160px');
    });

    it('does not render a page when it was aborted while the page was loading', async () => {
      const { lib, page } = makeRenderingLib();
      const pdf = await openDocument(lib);
      const controller = new AbortController();

      const rendering = pdf.renderThumbnail(
        1,
        document.createElement('canvas'),
        120,
        controller.signal,
      );
      controller.abort();
      await rendering;

      expect(page.render).not.toHaveBeenCalled();
    });

    it('cancels the render in flight when aborted, without surfacing the cancellation', async () => {
      const { lib, page, renderTask } = makeRenderingLib();
      let rejectRender!: (reason: unknown) => void;
      renderTask.promise = new Promise((_, reject) => (rejectRender = reject));
      renderTask.cancel.mockImplementation(() =>
        rejectRender(new Error('RenderingCancelledException')),
      );
      const pdf = await openDocument(lib);
      const controller = new AbortController();

      const rendering = pdf.renderThumbnail(
        1,
        document.createElement('canvas'),
        120,
        controller.signal,
      );
      await vi.waitFor(() => expect(page.render).toHaveBeenCalled());
      controller.abort();

      await expect(rendering).resolves.toBeUndefined();
      expect(renderTask.cancel).toHaveBeenCalledTimes(1);
    });

    it('surfaces a render failure that was not caused by an abort', async () => {
      const { lib, renderTask } = makeRenderingLib();
      renderTask.promise = Promise.reject(new Error('boom'));
      const pdf = await openDocument(lib);

      await expect(
        pdf.renderThumbnail(1, document.createElement('canvas'), 120, new AbortController().signal),
      ).rejects.toThrow('boom');
    });
  });
});
