/**
 * `file` is `createOnly`: the client supplies it at creation and never again. The read side signs
 * `file.url` on every read, so an edit form that echoed `file` back would persist a signed URL.
 */
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import {
  type BusinessPartnerPortalSupplierDocument,
  BusinessPartnerPortalSupplierDocumentReceptionChannelEnum,
  BusinessPartnerPortalSupplierDocumentStatusEnum,
} from '@src/src/app/aurora.types';
import scopeEn from '../../../../../../../../public/i18n/business-partner-portal/en.json';
import { SupplierDocumentFormComponent } from './supplier-document-form.component';

// jsdom has no ResizeObserver / IntersectionObserver / scrollIntoView, which the selectors use.
class NoopObserver {
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
}
globalThis.ResizeObserver = NoopObserver as unknown as typeof ResizeObserver;
globalThis.IntersectionObserver = NoopObserver as unknown as typeof IntersectionObserver;
Element.prototype.scrollIntoView ??= () => undefined;

const SIGNED_FILE = {
  id: 'file-1',
  url: 'http://localhost/f.pdf?exp=1&sig=abc',
} as unknown as BusinessPartnerPortalSupplierDocument['file'];

const initial = {
  id: 'doc-1',
  receptionChannel: BusinessPartnerPortalSupplierDocumentReceptionChannelEnum.MANUAL,
  status: BusinessPartnerPortalSupplierDocumentStatusEnum.UPLOADED,
  retryCount: 0,
  file: SIGNED_FILE,
} as unknown as BusinessPartnerPortalSupplierDocument;

async function submitIn(mode: 'new' | 'edit') {
  TestBed.configureTestingModule({
    imports: [
      SupplierDocumentFormComponent,
      TranslocoTestingModule.forRoot({
        langs: { en: { 'business-partner-portal': scopeEn } },
        translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
      }),
    ],
  });
  const fixture = TestBed.createComponent(SupplierDocumentFormComponent);
  fixture.componentRef.setInput('mode', mode);
  fixture.componentRef.setInput('initial', initial);
  const saved: BusinessPartnerPortalSupplierDocument[] = [];
  fixture.componentInstance.save.subscribe((payload) => saved.push(payload));
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.componentInstance.submit();
  await fixture.whenStable();
  return saved;
}

describe('SupplierDocumentFormComponent save payload', () => {
  it('omits `file` in edit mode, so the signed read URL is never written back', async () => {
    const [payload] = await submitIn('edit');
    expect(payload).toBeDefined();
    expect('file' in payload).toBe(false);
  });

  it('keeps `file` in new mode', async () => {
    const [payload] = await submitIn('new');
    expect(payload).toBeDefined();
    expect('file' in payload).toBe(true);
  });
});
