/**
 * Tests for `<au-supplier-document-upload-dialog>` — the back-office (MANUAL channel) upload.
 *
 *   - AC1: dropped files are filtered to PDF/JPG/PNG; the rest are named in a visible message.
 *   - AC2: the receiving legal entity is required and is sent with EVERY file of the batch
 *          (and no supplier/tenant).
 *   - AC3: a failing file does not stop the others; the batch is tracked by the shared panel
 *          (see progress-uploader.service.spec.ts) and the dialog closes at once.
 */
import '@angular/compiler';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { ProgressUploaderService } from '@aurora';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { type BusinessPartnerPortalLegalEntity } from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { of, throwError } from 'rxjs';
import scopeEn from '../../../../../../../../public/i18n/business-partner-portal/en.json';
import {
  SupplierDocumentUploadDialogComponent,
  type SupplierDocumentUploadResult,
} from './supplier-document-upload-dialog.component';

const LEGAL_ENTITY_ID = 'legal-entity-1';
const legalEntities = [
  { id: LEGAL_ENTITY_ID, name: 'Acme SL' },
  { id: 'legal-entity-2', name: 'Globex SA' },
] as BusinessPartnerPortalLegalEntity[];

// jsdom has no ResizeObserver; the Spartan dialog primitives observe their content with it.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

const file = (name: string, type: string) => new File(['x'], name, { type });
const pdf = (name: string) => file(name, 'application/pdf');

function setup(
  mutate: (options: { variables: { payload: Record<string, unknown> } }) => unknown,
  options: BusinessPartnerPortalLegalEntity[] = legalEntities,
) {
  const apollo = { mutate: vi.fn(mutate) };
  TestBed.configureTestingModule({
    imports: [
      SupplierDocumentUploadDialogComponent,
      TranslocoTestingModule.forRoot({
        langs: { en: { 'business-partner-portal': scopeEn } },
        translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
      }),
    ],
    providers: [{ provide: Apollo, useValue: apollo }],
  });
  const fixture = TestBed.createComponent(SupplierDocumentUploadDialogComponent);
  fixture.componentRef.setInput('open', true);
  fixture.componentRef.setInput('legalEntityOptions', options);
  const results: SupplierDocumentUploadResult[] = [];
  fixture.componentInstance.uploaded.subscribe((result) => results.push(result));
  const started: void[] = [];
  fixture.componentInstance.uploadStarted.subscribe(() => started.push(undefined));
  return { fixture, apollo, results, started };
}

/** The dialog content lives in an overlay portal, so it is queried from the document. */
const text = () => document.body.textContent ?? '';

async function settle(fixture: ComponentFixture<unknown>) {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

const dropFiles = async (fixture: ComponentFixture<unknown>, files: File[]) => {
  const zone = document.body.querySelector('[data-testid="upload-drop-zone"]')!;
  const event = new Event('drop', { bubbles: true, cancelable: true }) as DragEvent;
  Object.defineProperty(event, 'dataTransfer', { value: { files } });
  zone.dispatchEvent(event);
  await settle(fixture);
};

const uploadButton = () =>
  document.body.querySelector<HTMLButtonElement>('[data-testid="upload-submit"]')!;

const selectLegalEntity = async (
  fixture: ComponentFixture<SupplierDocumentUploadDialogComponent>,
) => {
  (
    fixture.componentInstance as unknown as { legalEntityId: { set(v: string): void } }
  ).legalEntityId.set(LEGAL_ENTITY_ID);
  await settle(fixture);
};

afterEach(() => {
  TestBed.inject(ProgressUploaderService).clear();
  document.body.innerHTML = '';
});

describe('SupplierDocumentUploadDialogComponent', () => {
  it('rejects formats other than PDF/JPG/PNG with a visible message naming each rejected file', async () => {
    const { fixture } = setup(() => of({ data: {} }));
    await settle(fixture);

    await dropFiles(fixture, [
      pdf('ok.pdf'),
      file('sheet.xlsx', 'application/vnd.ms-excel'),
      file('notes.txt', 'text/plain'),
    ]);

    const alert = document.body.querySelector('[role="alert"]');
    expect(alert?.textContent).toContain('sheet.xlsx');
    expect(alert?.textContent).toContain('notes.txt');
    expect(alert?.textContent).not.toContain('ok.pdf');
    // The accepted file is queued, the rejected ones are not.
    expect(text()).toContain('ok.pdf');
    expect(document.body.querySelectorAll('[data-testid="upload-row"]').length).toBe(1);
  });

  it('sets the accept attribute of the file input to the three formats', async () => {
    const { fixture } = setup(() => of({ data: {} }));
    await settle(fixture);

    const accept = document.body.querySelector('input[type="file"]')!.getAttribute('accept')!;
    expect(accept).toContain('.pdf');
    expect(accept).toContain('.png');
    expect(accept).toContain('.jpg');
  });

  it('keeps the upload disabled until a legal entity is chosen', async () => {
    const { fixture } = setup(() => of({ data: {} }));
    await settle(fixture);
    await dropFiles(fixture, [pdf('a.pdf')]);

    expect(uploadButton().disabled).toBe(true);

    await selectLegalEntity(fixture);
    expect(uploadButton().disabled).toBe(false);
  });

  it('preselects the legal entity when it is the only one, also for the next batch', async () => {
    const { fixture, apollo } = setup(() => of({ data: {} }), [legalEntities[0]]);
    await settle(fixture);
    await dropFiles(fixture, [pdf('a.pdf')]);

    expect(uploadButton().disabled).toBe(false);

    uploadButton().click();
    await settle(fixture);
    await dropFiles(fixture, [pdf('b.pdf')]);

    expect(uploadButton().disabled).toBe(false);
    expect(apollo.mutate.mock.calls[0][0].variables.payload['legalEntityId']).toBe(LEGAL_ENTITY_ID);
  });

  it('sends the chosen legal entity with every file and no supplier or tenant', async () => {
    const { fixture, apollo } = setup(() =>
      of({ data: { businessPartnerPortalUploadFilesSupplierDocument: { id: 'x' } } }),
    );
    await settle(fixture);
    await dropFiles(fixture, [pdf('a.pdf'), pdf('b.pdf'), file('c.png', 'image/png')]);
    await selectLegalEntity(fixture);

    uploadButton().click();
    await settle(fixture);

    expect(apollo.mutate).toHaveBeenCalledTimes(3);
    for (const [options] of apollo.mutate.mock.calls) {
      const { payload } = options.variables;
      expect(payload['legalEntityId']).toBe(LEGAL_ENTITY_ID);
      expect(payload).not.toHaveProperty('tenantId');
      expect(payload).not.toHaveProperty('businessPartnerId');
    }
  });

  it('starts one upload per file, resets and closes the dialog, and reports the successes', async () => {
    const { fixture, apollo, results, started } = setup(({ variables }) => {
      const [{ file: sent }] = variables.payload['files'] as { file: File }[];
      return sent.name === 'bad.pdf'
        ? throwError(() => new Error('Storage unavailable'))
        : of({ data: { businessPartnerPortalUploadFilesSupplierDocument: { id: 'x' } } });
    });
    await settle(fixture);
    await dropFiles(fixture, [pdf('good.pdf'), pdf('bad.pdf'), pdf('also-good.pdf')]);
    await selectLegalEntity(fixture);

    uploadButton().click();
    await settle(fixture);

    // A failing file does not stop the others.
    expect(apollo.mutate).toHaveBeenCalledTimes(3);
    for (const [options] of apollo.mutate.mock.calls) {
      expect(options.variables.payload['legalEntityId']).toBe(LEGAL_ENTITY_ID);
    }
    // The dialog asks to close and is left clean; per-file status lives in the shared panel.
    expect(started).toHaveLength(1);
    expect(document.body.querySelectorAll('[data-testid="upload-row"]').length).toBe(0);
    expect(uploadButton().disabled).toBe(true);
    expect(results).toEqual([{ successCount: 2, failureCount: 1 }]);
    const panel = TestBed.inject(ProgressUploaderService).uploads();
    expect(panel.map((item) => [item.fileName, item.status])).toEqual([
      ['good.pdf', 'completed'],
      ['bad.pdf', 'error'],
      ['also-good.pdf', 'completed'],
    ]);
  });

  it('does not emit `uploaded` when every file failed', async () => {
    const { fixture, results, started } = setup(() => throwError(() => new Error('down')));
    await settle(fixture);
    await dropFiles(fixture, [pdf('a.pdf'), pdf('b.pdf')]);
    await selectLegalEntity(fixture);

    uploadButton().click();
    await settle(fixture);

    expect(started).toHaveLength(1);
    expect(results).toEqual([]);
  });
});
