import '@angular/compiler';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { PDF_VIEWER_ENGINE, PdfViewer, type PdfViewerEngine } from '@aurora/components/pdf-viewer';
import { TranslocoTestingModule } from '@jsverse/transloco';
import scopeEn from '../../../../../../../../public/i18n/business-partner-portal/en.json';
import { type SupplierDocumentKind } from '../features/purchase-invoice-header-supplier-document.view';
import { PurchaseInvoiceDocumentPanel } from './purchase-invoice-document-panel.component';

/** pdf.js is behind a token: the panel is proved by what it hands the viewer, not by what is drawn. */
function fakePdfEngine() {
  const engine: PdfViewerEngine = {
    load: vi.fn(() => ({
      promise: new Promise<never>(() => undefined),
      destroy: vi.fn().mockResolvedValue(undefined),
    })),
    createViewer: vi.fn(async () => ({
      show: vi.fn(),
      clear: vi.fn(),
      goToPage: vi.fn(),
      zoomIn: vi.fn(),
      zoomOut: vi.fn(),
      destroy: vi.fn(),
    })),
  };

  return engine;
}

function setup(inputs: {
  kind: SupplierDocumentKind | null;
  src?: string | null;
  alt?: string;
  documentNumber?: string;
}) {
  const engine = fakePdfEngine();
  TestBed.configureTestingModule({
    imports: [
      PurchaseInvoiceDocumentPanel,
      TranslocoTestingModule.forRoot({
        langs: { en: { 'business-partner-portal': scopeEn, PdfViewer: {} } },
        translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
      }),
    ],
    providers: [{ provide: PDF_VIEWER_ENGINE, useValue: engine }],
  });
  const fixture = TestBed.createComponent(PurchaseInvoiceDocumentPanel);
  fixture.componentRef.setInput('kind', inputs.kind);
  fixture.componentRef.setInput('src', inputs.src ?? null);
  fixture.componentRef.setInput('alt', inputs.alt ?? '');
  fixture.componentRef.setInput('documentNumber', inputs.documentNumber ?? '');
  fixture.detectChanges();
  const failures: void[] = [];
  fixture.componentInstance.imageError.subscribe(() => failures.push(undefined));

  return { fixture, engine, failures };
}

const settle = async (fixture: ComponentFixture<unknown>) => {
  await fixture.whenStable();
  fixture.detectChanges();
};

const image = (fixture: ComponentFixture<unknown>) =>
  fixture.nativeElement.querySelector('img') as HTMLImageElement | null;

describe('PurchaseInvoiceDocumentPanel', () => {
  it('states that no document is linked, with no viewer and no image', async () => {
    const { fixture } = setup({ kind: null });
    await settle(fixture);

    expect(fixture.nativeElement.textContent).toContain('No linked document');
    expect(fixture.debugElement.query(By.directive(PdfViewer))).toBeNull();
    expect(image(fixture)).toBeNull();
  });

  it('shows the document number only when there is one', async () => {
    const { fixture } = setup({ kind: 'pdf', src: 'https://files.test/a.pdf', documentNumber: '' });
    await settle(fixture);

    expect(fixture.nativeElement.textContent).not.toContain('Document Number');
  });

  it('shows the document number when there is one', async () => {
    const { fixture } = setup({
      kind: 'pdf',
      src: 'https://files.test/a.pdf',
      documentNumber: 'SDOC-9',
    });
    await settle(fixture);

    expect(fixture.nativeElement.textContent).toContain('Document Number');
    expect(fixture.nativeElement.textContent).toContain('SDOC-9');
  });

  it('shows a PDF in the shared viewer with the url it is given, and follows a renewed url', async () => {
    const { fixture, engine } = setup({ kind: 'pdf', src: 'https://files.test/doc.pdf?sig=first' });
    await settle(fixture);

    const viewer = fixture.debugElement.query(By.directive(PdfViewer));
    expect(viewer.componentInstance.src()).toBe('https://files.test/doc.pdf?sig=first');
    expect(engine.load).toHaveBeenCalledWith('https://files.test/doc.pdf?sig=first');
    expect(image(fixture)).toBeNull();

    fixture.componentRef.setInput('src', 'https://files.test/doc.pdf?sig=renewed');
    await settle(fixture);

    expect(engine.load).toHaveBeenLastCalledWith('https://files.test/doc.pdf?sig=renewed');
  });

  it('shows the PDF viewer without its own border, inside the panel frame', async () => {
    const { fixture } = setup({ kind: 'pdf', src: 'https://files.test/doc.pdf' });
    await settle(fixture);

    expect(fixture.debugElement.query(By.directive(PdfViewer)).componentInstance.borderless()).toBe(
      true,
    );
  });

  it('shows a JPG or PNG as an image with the text alternative it is given', async () => {
    const { fixture } = setup({
      kind: 'image',
      src: 'https://files.test/scan.png',
      alt: 'Scanned SDOC-1',
    });
    await settle(fixture);

    expect(image(fixture)?.getAttribute('src')).toBe('https://files.test/scan.png');
    expect(image(fixture)?.getAttribute('alt')).toBe('Scanned SDOC-1');
    expect(fixture.debugElement.query(By.directive(PdfViewer))).toBeNull();
  });

  it('offers only a link when the file is neither a PDF nor an image', async () => {
    const { fixture } = setup({ kind: 'other', src: 'https://files.test/data.zip' });
    await settle(fixture);

    expect(fixture.debugElement.query(By.directive(PdfViewer))).toBeNull();
    expect(image(fixture)).toBeNull();
    expect(fixture.nativeElement.querySelector('a')?.getAttribute('href')).toBe(
      'https://files.test/data.zip',
    );
  });

  describe('open document', () => {
    const openLink = (fixture: ComponentFixture<unknown>) =>
      fixture.nativeElement.querySelector(
        '[data-testid="open-document"]',
      ) as HTMLAnchorElement | null;

    it('puts the open-document link in the PDF viewer toolbar, as a named icon', async () => {
      const { fixture } = setup({ kind: 'pdf', src: 'https://files.test/doc.pdf' });
      await settle(fixture);

      const viewer = fixture.debugElement.query(By.directive(PdfViewer))
        .nativeElement as HTMLElement;
      const link = openLink(fixture);
      expect(viewer.querySelector('[data-testid="toolbar"]')?.contains(link)).toBe(true);
      expect(link?.getAttribute('href')).toBe('https://files.test/doc.pdf');
      expect(link?.getAttribute('target')).toBe('_blank');
      expect(link?.getAttribute('aria-label')).toBe('Open document');
      expect(fixture.nativeElement.querySelectorAll('a')).toHaveLength(1);
    });

    it('shows no header bar for a PDF without a document number', async () => {
      const { fixture } = setup({ kind: 'pdf', src: 'https://files.test/doc.pdf' });
      await settle(fixture);

      expect(fixture.nativeElement.querySelector('[data-testid="document-header"]')).toBeNull();
    });

    it('keeps the open-document link in the header bar for an image', async () => {
      const { fixture } = setup({ kind: 'image', src: 'https://files.test/scan.png' });
      await settle(fixture);

      const header = fixture.nativeElement.querySelector('[data-testid="document-header"]');
      expect(header?.contains(openLink(fixture))).toBe(true);
      expect(openLink(fixture)?.getAttribute('href')).toBe('https://files.test/scan.png');
    });
  });

  describe('image failures', () => {
    it('reports a failed image load', async () => {
      const { fixture, failures } = setup({ kind: 'image', src: 'https://files.test/scan.png' });
      await settle(fixture);

      image(fixture)!.dispatchEvent(new Event('error'));

      expect(failures).toHaveLength(1);
    });

    it('does not report again while the new url keeps failing, until an image loads', async () => {
      const { fixture, failures } = setup({ kind: 'image', src: 'https://files.test/scan.png' });
      await settle(fixture);

      image(fixture)!.dispatchEvent(new Event('error'));
      image(fixture)!.dispatchEvent(new Event('error'));
      expect(failures).toHaveLength(1);

      image(fixture)!.dispatchEvent(new Event('load'));
      image(fixture)!.dispatchEvent(new Event('error'));
      expect(failures).toHaveLength(2);
    });
  });
});
