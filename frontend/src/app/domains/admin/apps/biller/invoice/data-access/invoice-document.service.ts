import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { TokenStore } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { toast } from '@spartan-ng/brain/sonner';
import type { BillerInvoice } from '@src/src/app/aurora.types';
import { environment } from '@src/src/environments/environment';
import { catchError, of } from 'rxjs';

/**
 * The panel's FIRST authenticated REST call (design D9). The Bearer token is otherwise attached
 * only inside the Apollo chain (`headersLink` in `apollo.factory.ts`); an `HttpInterceptor` would
 * stamp it on EVERY `HttpClient` request instead, including the Transloco JSON fetches, so this
 * service builds the `Authorization` header itself for its one caller.
 *
 * `use-table-export.ts`'s `downloadFile` was evaluated and declined for this: it is not exported,
 * takes a `string` rather than a `Blob`, and prepends a UTF-8 BOM that corrupts a PDF. This service
 * owns its own anchor-click download instead.
 */
@Service()
export class InvoiceDocumentService {
  private readonly http = inject(HttpClient);
  private readonly tokenStore = inject(TokenStore);
  private readonly transloco = inject(TranslocoService);

  /** Downloads the given invoice's rendered PDF, named after its `number`. */
  download(invoice: Pick<BillerInvoice, 'id' | 'number'>): void {
    this.http
      .get(`${environment.api.rest}/biller/invoice-document/${invoice.id}`, {
        responseType: 'blob',
        headers: { Authorization: `Bearer ${this.tokenStore.accessToken()}` },
      })
      .pipe(
        catchError(() => {
          toast.error(this.transloco.translate('biller.invoice.DownloadFailed'));
          return of(null);
        }),
      )
      .subscribe((blob) => {
        if (!blob) return;
        this.triggerDownload(blob, `${invoice.number}.pdf`);
      });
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
