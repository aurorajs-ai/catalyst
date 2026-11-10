/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/supplier-document.module.yaml
 */
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { resolveStorageFileUrl, useAggregateShell, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCloudUpload, lucideDownload } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import {
  type BusinessPartnerPortalBusinessPartner,
  type BusinessPartnerPortalLegalEntity,
  type BusinessPartnerPortalPurchaseInvoiceHeader,
  type BusinessPartnerPortalSupplierDocument,
} from '@src/src/app/aurora.types';
import { SUPPLIER_DOCUMENT_DETAIL_CONFIG } from '../data-access/supplier-document.detail-config';
import { SUPPLIER_DOCUMENT_LIST_CONFIG } from '../data-access/supplier-document.list-config';
import { SupplierDocumentFormComponent } from './supplier-document-form.component';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmSpinnerImports,
    SupplierDocumentFormComponent,
  ],
  providers: [
    provideIcons({ lucideCloudUpload, lucideDownload }),
    provideTranslocoScope('business-partner-portal'),
  ],
  template: `
    <ng-container *transloco="let t; scope: 'business-partner-portal'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div class="mb-2 flex items-center justify-between">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideCloudUpload"
              class="text-[1em]"
            />
            {{ mode() === 'new' ? t('Create') : t('Edit') }}
            {{ t('business-partner-portal.supplier-document.SupplierDocument') }}
          </h1>
          <!-- #region AI customizations: signed download link (task 8.1) -->
          @if (fileUrl(); as url) {
            <a
              [href]="url"
              hlmBtn
              variant="outline"
              size="sm"
              target="_blank"
              rel="noopener"
            >
              <ng-icon
                name="lucideDownload"
                class="text-[1em]"
              />
              {{ t('business-partner-portal.supplier-document.DownloadFile') }}
            </a>
          }
          <!-- #endregion -->
        </div>

        <!-- Toolbar -->
        <div class="flex items-center justify-end gap-2">
          <button
            hlmBtn
            variant="outline"
            size="sm"
            (click)="onCancel()"
          >
            {{ t('Cancel') }}
          </button>
          <button
            type="submit"
            [disabled]="
              form.signalForm().invalid() || !form.signalForm().dirty() || shell.loading()
            "
            hlmBtn
            size="sm"
            form="supplier-document-form"
          >
            @if (shell.loading()) {
              <hlm-spinner class="text-sm" />
            }
            {{ mode() === 'new' ? t('Create') : t('Save') }}
          </button>
        </div>

        <!-- Form card -->
        <section hlmCard>
          <div hlmCardHeader>
            <h3 hlmCardTitle>
              {{ t('business-partner-portal.supplier-document.SupplierDocumentDetails') }}
            </h3>
            <p hlmCardDescription>
              {{
                t('business-partner-portal.supplier-document.SupplierDocumentDetailsDescription')
              }}
            </p>
          </div>
          <div hlmCardContent>
            <au-supplier-document-form
              #form
              [initial]="shell.initial()"
              [mode]="mode()"
              [businessPartnerOptions]="businessPartnerOptions()"
              [legalEntityOptions]="legalEntityOptions()"
              [purchaseInvoiceHeaderOptions]="purchaseInvoiceHeaderOptions()"
              (save)="onSave($event)"
              (cancel)="onCancel()"
            />
          </div>
        </section>
      </div>
    </ng-container>
  `,
})
export default class SupplierDocumentDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // signals
  readonly mode = signal<'new' | 'edit'>(this.route.snapshot.data['mode']);

  readonly shell = useAggregateShell<BusinessPartnerPortalSupplierDocument>({
    listConfig: SUPPLIER_DOCUMENT_LIST_CONFIG,
    detailConfig: SUPPLIER_DOCUMENT_DETAIL_CONFIG,
  });

  readonly businessPartnerOptions = signal<BusinessPartnerPortalBusinessPartner[]>([]);
  readonly legalEntityOptions = signal<BusinessPartnerPortalLegalEntity[]>([]);
  readonly purchaseInvoiceHeaderOptions = signal<BusinessPartnerPortalPurchaseInvoiceHeader[]>([]);

  // #region AI customizations: signed download link (task 8.1)
  // `file` is a JSON scalar (typed `any` — see aurora.types.ts). The backend
  // signs `file.url` on read (find-by-id handler), so it already arrives as a
  // short-TTL signed URL; no extra fetch needed here. Making it followable from
  // an `href` is `resolveStorageFileUrl`'s job (shared with the purchase-invoice
  // source-document card, which renders the same descriptor).
  readonly fileUrl = computed<string | null>(() => {
    const file = this.shell.initial()?.file as { url?: string } | null | undefined;

    return resolveStorageFileUrl(file?.url);
  });
  // #endregion

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    {
      translation: 'navigation.SupplierDocuments',
      link: '/business-partner-portal/supplier-document',
    },
    { translation: this.mode() === 'new' ? 'Create' : 'Edit' },
  ]);

  constructor() {
    const data = (this.route.snapshot.data['item'] ?? this.route.snapshot.data['init']) as
      | {
          item?: BusinessPartnerPortalSupplierDocument | null;
          businessPartnerOptions?: BusinessPartnerPortalBusinessPartner[];
          legalEntityOptions?: BusinessPartnerPortalLegalEntity[];
          purchaseInvoiceHeaderOptions?: BusinessPartnerPortalPurchaseInvoiceHeader[];
        }
      | null
      | undefined;
    if (data?.item) {
      this.shell.setInitial(data.item);
    }
    this.businessPartnerOptions.set(data?.businessPartnerOptions ?? []);
    this.legalEntityOptions.set(data?.legalEntityOptions ?? []);
    this.purchaseInvoiceHeaderOptions.set(data?.purchaseInvoiceHeaderOptions ?? []);
  }

  async onSave(value: BusinessPartnerPortalSupplierDocument): Promise<void> {
    try {
      await this.shell.save(value, this.mode());
      const verb = this.mode() === 'new' ? 'Created.M' : 'Saved.M';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.router.navigate(['/business-partner-portal/supplier-document']);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onCancel(): void {
    this.router.navigate(['/business-partner-portal/supplier-document']);
  }
}
