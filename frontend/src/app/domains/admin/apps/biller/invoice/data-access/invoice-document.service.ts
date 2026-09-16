import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { SessionRecoveryCoordinatorService, TokenStore } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { toast } from '@spartan-ng/brain/sonner';
import type { BillerInvoice } from '@src/src/app/aurora.types';
import { environment } from '@src/src/environments/environment';
import { catchError, Observable, of, switchMap } from 'rxjs';

/**
 * The panel's FIRST authenticated REST call (design D9). The Bearer token is otherwise attached
 * only inside the Apollo chain (`headersLink` in `apollo.factory.ts`); an `HttpInterceptor` would
 * stamp it on EVERY `HttpClient` request instead, including the Transloco JSON fetches, so this
 * service builds the `Authorization` header itself for its one caller.
 *
 * `use-table-export.ts`'s `downloadFile` was evaluated and declined for this: it is not exported,
 * takes a `string` rather than a `Blob`, and prepends a UTF-8 BOM that corrupts a PDF. This service
 * owns its own anchor-click download instead.
 *
 * A 401 is NOT wired through an `HttpInterceptor` (design D9 rules that out, same reason as the
 * header above) or a hand-rolled refresh (design D9 rules out duplicating that machinery too).
 * Instead it calls the SAME single-flight `SessionRecoveryCoordinatorService` the Apollo `ErrorLink`
 * delegates to (`apollo.factory.ts`) — a plain, always-provided service (`provideAuthentication()`),
 * reachable here with no DI cycle to avoid (unlike Apollo, this service has no construction-time
 * edge back into `authentication`, so it injects the coordinator directly instead of lazily through
 * a captured `Injector`).
 */
@Service()
export class InvoiceDocumentService {
  private readonly http = inject(HttpClient);
  private readonly tokenStore = inject(TokenStore);
  private readonly transloco = inject(TranslocoService);
  private readonly sessionRecovery = inject(SessionRecoveryCoordinatorService);

  /** Downloads the given invoice's rendered PDF, named after its `number`. */
  download(invoice: Pick<BillerInvoice, 'id' | 'number'>): void {
    // Stamped at request time, mirroring `headersLink`'s `IDENTITY_GENERATION_CONTEXT_KEY` — the
    // identity a recovered 401 is allowed to retry under is the one the ORIGINAL request was sent
    // for, not whatever is active once the response comes back.
    const stampedGeneration = this.tokenStore.identityGeneration();

    this.requestDocument(invoice.id)
      .pipe(
        catchError((error: unknown) => {
          if (error instanceof HttpErrorResponse && error.status === 401) {
            return this.recoverAndRetry(invoice.id, stampedGeneration);
          }
          toast.error(this.transloco.translate('biller.invoice.DownloadFailed'));
          return of(null);
        }),
      )
      .subscribe((blob) => {
        if (!blob) return;
        this.triggerDownload(blob, `${invoice.number}.pdf`);
      });
  }

  private requestDocument(invoiceId: string): Observable<Blob> {
    return this.http.get(`${environment.api.rest}/biller/invoice-document/${invoiceId}`, {
      responseType: 'blob',
      headers: { Authorization: `Bearer ${this.tokenStore.accessToken()}` },
    });
  }

  // On 'retry', the coordinator already refreshed the credential — re-send once with the fresh
  // token. On 'terminate', the coordinator already told the operator what happened (session-expiry
  // notice, or sign-out) — no separate generic toast on top of it.
  private recoverAndRetry(invoiceId: string, stampedGeneration: number): Observable<Blob | null> {
    return this.sessionRecovery.recoverForOperation(stampedGeneration).pipe(
      switchMap((outcome) => {
        if (outcome !== 'retry') return of(null);
        return this.requestDocument(invoiceId).pipe(
          catchError(() => {
            toast.error(this.transloco.translate('biller.invoice.DownloadFailed'));
            return of(null);
          }),
        );
      }),
    );
  }

  private triggerDownload(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
  }
}
