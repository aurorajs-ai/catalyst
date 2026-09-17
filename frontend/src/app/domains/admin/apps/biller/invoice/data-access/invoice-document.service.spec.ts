/**
 * TDD spec for InvoiceDocumentService — the panel's FIRST authenticated REST call (design D9).
 *
 * The Bearer token is otherwise attached only inside the Apollo chain (`headersLink` in
 * `apollo.factory.ts`); this service builds the `Authorization` header itself, so what must be
 * proven here is that the header actually reaches the request — a test that only checked the
 * endpoint URL would pass even with no token attached at all.
 *
 * Tests cover:
 *  A. The request carries `Authorization: Bearer <token>` read from `TokenStore.accessToken()`.
 *  B. The request targets `<api.rest>/biller/invoice-document/:id` with `responseType: 'blob'`.
 *  C. A successful response triggers a browser download of the received blob.
 *  D. A failed request surfaces through the panel's toast error path and triggers NO download —
 *     no anchor click, no object URL created.
 *  E. A 401 does NOT fall into the generic toast path — it is handed to
 *     `SessionRecoveryCoordinatorService`, the same single-flight recovery `apollo.factory.ts`'s
 *     `ErrorLink` delegates to, and its outcome ('retry' / 'terminate') decides what happens next.
 */
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { SessionRecoveryCoordinatorService, TokenStore } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { toast } from '@spartan-ng/brain/sonner';
import { of, type Observable } from 'rxjs';
import { InvoiceDocumentService } from './invoice-document.service';

describe('InvoiceDocumentService', () => {
  let service: InvoiceDocumentService;
  let httpTesting: HttpTestingController;
  let toastError: ReturnType<typeof vi.spyOn>;
  let anchorClick: ReturnType<typeof vi.spyOn>;
  let createObjectURL: ReturnType<typeof vi.spyOn>;
  let revokeObjectURL: ReturnType<typeof vi.spyOn>;
  let recoverForOperation: ReturnType<typeof vi.fn<(generation: number) => Observable<string>>>;

  const invoice = { id: 'invoice-1', number: 'CI0012081237-0725' };

  beforeEach(() => {
    toastError = vi.spyOn(toast, 'error').mockImplementation(() => undefined as never);
    anchorClick = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);
    createObjectURL = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-url');
    revokeObjectURL = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    recoverForOperation = vi.fn(() => of('terminate'));

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: TokenStore,
          useValue: { accessToken: () => 'test-access-token', identityGeneration: () => 1 },
        },
        { provide: TranslocoService, useValue: { translate: (key: string) => key } },
        { provide: SessionRecoveryCoordinatorService, useValue: { recoverForOperation } },
      ],
    });

    service = TestBed.inject(InvoiceDocumentService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
    vi.restoreAllMocks();
  });

  // ─── A + B. Request shape ────────────────────────────────────────────────

  it('attaches the Authorization header built from the stored access token', () => {
    service.download(invoice);

    const req = httpTesting.expectOne(() => true);
    expect(req.request.headers.get('Authorization')).toBe('Bearer test-access-token');
    req.flush(new Blob(['%PDF']));
  });

  it('requests the endpoint api.rest + /biller/invoice-document/:id with responseType blob', () => {
    service.download(invoice);

    const req = httpTesting.expectOne((r) =>
      r.url.endsWith(`/biller/invoice-document/${invoice.id}`),
    );
    expect(req.request.method).toBe('GET');
    expect(req.request.responseType).toBe('blob');
    req.flush(new Blob(['%PDF']));
  });

  // ─── C. Success triggers a download ──────────────────────────────────────

  it('triggers a browser download of the received blob on success', () => {
    service.download(invoice);

    const req = httpTesting.expectOne(() => true);
    const body = new Blob(['%PDF-fake-content']);
    req.flush(body);

    expect(createObjectURL).toHaveBeenCalledWith(body);
    expect(anchorClick).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-url');
  });

  // ─── D. Failure surfaces through the panel's error path, no file written ─

  it('surfaces a failed request through toast.error and triggers no download', () => {
    service.download(invoice);

    const req = httpTesting.expectOne(() => true);
    req.flush(null, { status: 404, statusText: 'Not Found' });

    expect(toastError).toHaveBeenCalledTimes(1);
    expect(createObjectURL).not.toHaveBeenCalled();
    expect(anchorClick).not.toHaveBeenCalled();
  });

  it('surfaces a network error through toast.error and triggers no download', () => {
    service.download(invoice);

    const req = httpTesting.expectOne(() => true);
    req.error(new ProgressEvent('error'));

    expect(toastError).toHaveBeenCalledTimes(1);
    expect(createObjectURL).not.toHaveBeenCalled();
    expect(anchorClick).not.toHaveBeenCalled();
  });

  // ─── E. 401 goes through the sanctioned recovery service, not the generic toast ──

  it('hands a 401 to SessionRecoveryCoordinatorService instead of the generic toast, and shows no extra notice on terminate', () => {
    recoverForOperation.mockReturnValue(of('terminate'));

    service.download(invoice);

    const req = httpTesting.expectOne(() => true);
    req.flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(recoverForOperation).toHaveBeenCalledWith(1);
    // The coordinator already told the operator what happened (its own notice/sign-out) —
    // this service must not pile a second, generic "download failed" toast on top of it.
    expect(toastError).not.toHaveBeenCalled();
    expect(createObjectURL).not.toHaveBeenCalled();
    expect(anchorClick).not.toHaveBeenCalled();
  });

  it('retries the download once the coordinator refreshes the credential, and it succeeds', () => {
    recoverForOperation.mockReturnValue(of('retry'));

    service.download(invoice);

    const firstReq = httpTesting.expectOne(() => true);
    firstReq.flush(null, { status: 401, statusText: 'Unauthorized' });

    const retryReq = httpTesting.expectOne(() => true);
    const body = new Blob(['%PDF-retry']);
    retryReq.flush(body);

    expect(createObjectURL).toHaveBeenCalledWith(body);
    expect(anchorClick).toHaveBeenCalledTimes(1);
    expect(toastError).not.toHaveBeenCalled();
  });
});
