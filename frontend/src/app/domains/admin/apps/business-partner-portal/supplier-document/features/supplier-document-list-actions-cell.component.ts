/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/supplier-document.aurora.yaml
 *
 * #region customizations
 * Extended (not regenerated) with the validate/reject/recover row actions.
 * Each is gated by BOTH the row's current `status` (mirrors the legacy
 * `VALIDATABLE_STATUSES`/`REJECTABLE_STATUSES`/`RECOVERABLE_STATUSES` guards)
 * and the `businessPartnerPortal.supplierDocument.update` permission — the
 * backend only exposes ONE permission for all three transitions
 * (`@Auth('businessPartnerPortal.supplierDocument.update')` on all three
 * resolvers), so the frontend does not invent finer-grained gates the
 * backend doesn't enforce. Delete is gated only by its own
 * `businessPartnerPortal.supplierDocument.delete` permission.
 * #endregion
 */
import { Component, inject, input } from '@angular/core';
import { CurrentAccountService } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideBan,
  lucideCircleCheck,
  lucideMoreHorizontal,
  lucidePencil,
  lucideRotateCcw,
  lucideTrash2,
} from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';
import {
  BusinessPartnerPortalSupplierDocumentStatusEnum,
  type BusinessPartnerPortalSupplierDocument,
} from '@src/src/app/aurora.types';
import { injectFlexRenderContext, type CellContext } from '@tanstack/angular-table';

const VALIDATABLE_STATUSES: BusinessPartnerPortalSupplierDocumentStatusEnum[] = [
  BusinessPartnerPortalSupplierDocumentStatusEnum.UPLOADED,
];

const REJECTABLE_STATUSES: BusinessPartnerPortalSupplierDocumentStatusEnum[] = [
  BusinessPartnerPortalSupplierDocumentStatusEnum.UPLOADED,
  BusinessPartnerPortalSupplierDocumentStatusEnum.VALIDATED,
  BusinessPartnerPortalSupplierDocumentStatusEnum.SENT_FOR_PROCESSING,
  BusinessPartnerPortalSupplierDocumentStatusEnum.PROCESSING,
  BusinessPartnerPortalSupplierDocumentStatusEnum.PROCESSED,
  BusinessPartnerPortalSupplierDocumentStatusEnum.ERROR,
];

const RECOVERABLE_STATUSES: BusinessPartnerPortalSupplierDocumentStatusEnum[] = [
  BusinessPartnerPortalSupplierDocumentStatusEnum.REJECTED,
];

@Component({
  selector: 'au-supplier-document-list-actions-cell',
  imports: [TranslocoDirective, NgIcon, HlmButtonImports, HlmDropdownMenuImports],
  providers: [
    provideIcons({
      lucideMoreHorizontal,
      lucidePencil,
      lucideCircleCheck,
      lucideBan,
      lucideRotateCcw,
      lucideTrash2,
    }),
    provideTranslocoScope('business-partner-portal'),
  ],
  template: `
    <ng-container *transloco="let t; scope: 'business-partner-portal'">
      <div class="flex">
        <button
          class="h-6 w-6 p-0.5"
          [hlmDropdownMenuTrigger]="menu"
          align="start"
          hlmBtn
          variant="ghost"
        >
          <ng-icon name="lucideMoreHorizontal" />
          <span class="sr-only">{{ t('OpenMenu') }}</span>
        </button>
        <ng-template #menu>
          <hlm-dropdown-menu class="w-44">
            @if (canUpdate()) {
              <button
                hlmDropdownMenuItem
                (click)="onEdit()"
              >
                <ng-icon
                  name="lucidePencil"
                  class="mr-2"
                />
                {{ t('Edit') }}
              </button>
            }
            @if (canValidate()) {
              <button
                hlmDropdownMenuItem
                (click)="onValidate()"
              >
                <ng-icon
                  name="lucideCircleCheck"
                  class="mr-2"
                />
                {{ t('business-partner-portal.supplier-document.Validate') }}
              </button>
            }
            @if (canReject()) {
              <button
                class="text-destructive"
                hlmDropdownMenuItem
                (click)="onReject()"
              >
                <ng-icon
                  name="lucideBan"
                  class="mr-2"
                />
                {{ t('business-partner-portal.supplier-document.Reject') }}
              </button>
            }
            @if (canRecover()) {
              <button
                hlmDropdownMenuItem
                (click)="onRecover()"
              >
                <ng-icon
                  name="lucideRotateCcw"
                  class="mr-2"
                />
                {{ t('business-partner-portal.supplier-document.Recover') }}
              </button>
            }
            @if (canDelete()) {
              <button
                class="text-destructive"
                hlmDropdownMenuItem
                (click)="onDelete()"
              >
                <ng-icon
                  name="lucideTrash2"
                  class="mr-2"
                />
                {{ t('Delete') }}
              </button>
            }
          </hlm-dropdown-menu>
        </ng-template>
      </div>
    </ng-container>
  `,
})
export class SupplierDocumentListActionsCell {
  // injections
  private readonly context =
    injectFlexRenderContext<CellContext<BusinessPartnerPortalSupplierDocument, unknown>>();
  private readonly account = inject(CurrentAccountService);

  // inputs
  readonly onRequestEdit =
    input.required<(supplierDocument: BusinessPartnerPortalSupplierDocument) => void>();
  readonly onRequestValidate =
    input.required<(supplierDocument: BusinessPartnerPortalSupplierDocument) => void>();
  readonly onRequestReject =
    input.required<(supplierDocument: BusinessPartnerPortalSupplierDocument) => void>();
  readonly onRequestRecover =
    input.required<(supplierDocument: BusinessPartnerPortalSupplierDocument) => void>();
  readonly onRequestDelete =
    input.required<(supplierDocument: BusinessPartnerPortalSupplierDocument) => void>();

  protected canUpdate(): boolean {
    return this.account.hasPermission('businessPartnerPortal.supplierDocument.update');
  }

  /** @rule BR-BPP-SUPPLIER-DOCUMENT-019 */
  protected canDelete(): boolean {
    return this.account.hasPermission('businessPartnerPortal.supplierDocument.delete');
  }

  protected canValidate(): boolean {
    return this.canUpdate() && VALIDATABLE_STATUSES.includes(this.context.row.original.status);
  }

  protected canReject(): boolean {
    return this.canUpdate() && REJECTABLE_STATUSES.includes(this.context.row.original.status);
  }

  protected canRecover(): boolean {
    return this.canUpdate() && RECOVERABLE_STATUSES.includes(this.context.row.original.status);
  }

  onEdit() {
    this.onRequestEdit()(this.context.row.original);
  }

  onValidate() {
    this.onRequestValidate()(this.context.row.original);
  }

  onReject() {
    this.onRequestReject()(this.context.row.original);
  }

  onRecover() {
    this.onRequestRecover()(this.context.row.original);
  }

  onDelete() {
    this.onRequestDelete()(this.context.row.original);
  }
}
