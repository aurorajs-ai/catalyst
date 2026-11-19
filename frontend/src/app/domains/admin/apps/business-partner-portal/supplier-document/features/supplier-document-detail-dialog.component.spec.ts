import '@angular/compiler';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { type BusinessPartnerPortalSupplierDocument } from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { of, Subject } from 'rxjs';
import scopeEn from '../../../../../../../../public/i18n/business-partner-portal/en.json';
import { SupplierDocumentDetailDialogComponent } from './supplier-document-detail-dialog.component';

// jsdom has no ResizeObserver; the Spartan dialog primitives observe their content with it.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

const ROW = {
  id: 'doc-1',
  rowId: 4217,
  status: 'PROCESSED',
  receptionChannel: 'EMAIL',
  documentType: 'CREDIT_NOTE',
  legalEntity: { id: 'le-1', name: 'Acme SL' },
  // The list row carries the raw, UNSIGNED url: it must never reach the download link.
  file: { url: '/api/storage-account/file-manager/private/raw.pdf' },
} as unknown as BusinessPartnerPortalSupplierDocument;

const SIGNED = '/api/storage-account/file-manager/private/a.pdf?exp=1&sig=abc';

function setup(query: (options: { variables: { id: string } }) => unknown) {
  const apollo = { query: vi.fn(query) };
  TestBed.configureTestingModule({
    imports: [
      SupplierDocumentDetailDialogComponent,
      TranslocoTestingModule.forRoot({
        langs: { en: { View: 'View', Close: 'Close' }, 'business-partner-portal/en': scopeEn },
        translocoConfig: {
          defaultLang: 'en',
          availableLangs: ['en'],
          scopes: { keepCasing: true },
        },
        preloadLangs: true,
      }),
    ],
    providers: [{ provide: Apollo, useValue: apollo }],
  });
  const fixture = TestBed.createComponent(SupplierDocumentDetailDialogComponent);
  return { fixture, apollo };
}

async function settle(fixture: ComponentFixture<unknown>) {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

async function open(fixture: ComponentFixture<unknown>) {
  fixture.componentRef.setInput('document', ROW);
  fixture.componentRef.setInput('open', true);
  await settle(fixture);
}

const byIdResult = (file: unknown) => ({ data: { object: { id: 'doc-1', file } } });
/** The dialog content lives in an overlay portal, so it is queried from the document. */
const text = () => document.body.textContent ?? '';
const link = () => document.body.querySelector<HTMLAnchorElement>('[data-testid="download-file"]');

describe('SupplierDocumentDetailDialogComponent', () => {
  it('shows the five fields of the row, the legal entity by name and enums translated', async () => {
    const { fixture } = setup(() => of(byIdResult(null)));
    await open(fixture);

    expect(text()).toContain('4217');
    expect(text()).toContain('Processed');
    expect(text()).toContain('Email');
    expect(text()).toContain('Acme SL');
    expect(text()).toContain('Credit Note');
  });

  it('has no editable controls', async () => {
    const { fixture } = setup(() => of(byIdResult(null)));
    await open(fixture);

    expect(document.body.querySelectorAll('input, textarea, select').length).toBe(0);
  });

  it('offers the download with the signed url read by id, never the row url', async () => {
    const { fixture, apollo } = setup(() => of(byIdResult({ url: SIGNED })));
    await open(fixture);

    expect(apollo.query).toHaveBeenCalledTimes(1);
    expect(apollo.query.mock.calls[0][0]).toMatchObject({ variables: { id: 'doc-1' } });
    expect(link()?.href).toContain('sig=abc');
    expect(link()?.href).not.toContain('raw.pdf');
    expect(link()?.textContent).toContain('Download file');
  });

  it('hides the download while the by-id read is pending', async () => {
    const pending = new Subject<unknown>();
    const { fixture } = setup(() => pending);
    await open(fixture);

    expect(link()).toBeNull();

    pending.next(byIdResult({ url: SIGNED }));
    await settle(fixture);

    expect(link()).not.toBeNull();
  });

  it('hides the download when the read returns no file', async () => {
    const { fixture } = setup(() => of(byIdResult(null)));
    await open(fixture);

    expect(link()).toBeNull();
  });

  it('hides the download when the file has no url', async () => {
    const { fixture } = setup(() => of(byIdResult({ url: '' })));
    await open(fixture);

    expect(link()).toBeNull();
  });

  it('reads again on every open', async () => {
    const { fixture, apollo } = setup(() => of(byIdResult({ url: SIGNED })));
    await open(fixture);
    fixture.componentRef.setInput('open', false);
    await settle(fixture);
    await open(fixture);

    expect(apollo.query).toHaveBeenCalledTimes(2);
  });

  it('does not show the previous document download while the read of another row is pending', async () => {
    const OTHER = { ...ROW, id: 'doc-2', rowId: 4218 } as BusinessPartnerPortalSupplierDocument;
    const pending = new Subject<unknown>();
    const { fixture } = setup((options) =>
      options.variables.id === 'doc-1' ? of(byIdResult({ url: SIGNED })) : pending,
    );
    await open(fixture);
    expect(link()?.href).toContain('sig=abc');

    fixture.componentRef.setInput('document', OTHER);
    await settle(fixture);

    expect(link()).toBeNull();
  });
});
