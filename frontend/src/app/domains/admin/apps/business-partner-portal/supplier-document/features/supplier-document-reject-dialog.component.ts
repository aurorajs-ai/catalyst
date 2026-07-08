/**
 * Rejection dialog for `supplier-document`. Migrated from the legacy
 * `SupplierDocumentRejectionDialogComponent` (Material dialog + reactive
 * form) to a Spartan `hlm-dialog` + local signal, following the
 * `au-job-data-dialog` composition pattern.
 *
 * `rejectionNotes` is REQUIRED here — the backend field is optional, but a
 * rejection without a stated reason gives the supplier nothing to act on.
 */
import { Component, computed, effect, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';

@Component({
  selector: 'au-supplier-document-reject-dialog',
  imports: [
    FormsModule,
    TranslocoDirective,
    HlmDialogImports,
    HlmButtonImports,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    HlmSpinnerImports,
  ],
  providers: [provideTranslocoScope('business-partner-portal')],
  template: `
    <hlm-dialog
      [state]="open() ? 'open' : 'closed'"
      (closed)="onCancel()"
    >
      <hlm-dialog-content *hlmDialogPortal="let ctx">
        <ng-container *transloco="let t; scope: 'business-partner-portal'">
          <hlm-dialog-header>
            <h3 hlmDialogTitle>
              {{ t('business-partner-portal.supplier-document.RejectSupplierDocument') }}
            </h3>
            <p hlmDialogDescription>
              {{
                t('business-partner-portal.supplier-document.RejectSupplierDocumentDescription', {
                  documentNumber: documentNumber() ?? '',
                })
              }}
            </p>
          </hlm-dialog-header>

          <hlm-field class="mt-2">
            <label
              hlmLabel
              for="rejectionNotes"
            >
              {{ t('business-partner-portal.supplier-document.RejectionNotes') }}
              <span
                aria-hidden="true"
                class="text-muted-foreground/70 align-top text-xs"
              >
                *
              </span>
            </label>
            <textarea
              id="rejectionNotes"
              aria-required="true"
              class="h-24 w-full resize-y"
              [ngModel]="rejectionNotes()"
              [placeholder]="
                t('business-partner-portal.supplier-document.RejectionNotesPlaceholder')
              "
              hlmInput
              (ngModelChange)="rejectionNotes.set($event)"
            ></textarea>
          </hlm-field>

          <hlm-dialog-footer class="mt-4">
            <button
              type="button"
              hlmBtn
              variant="outline"
              (click)="ctx.close()"
            >
              {{ t('Cancel') }}
            </button>
            <button
              type="button"
              [disabled]="!isValid() || saving()"
              hlmBtn
              variant="destructive"
              (click)="onConfirm()"
            >
              @if (saving()) {
                <hlm-spinner class="mr-2 text-sm" />
              }
              {{ t('business-partner-portal.supplier-document.Reject') }}
            </button>
          </hlm-dialog-footer>
        </ng-container>
      </hlm-dialog-content>
    </hlm-dialog>
  `,
})
export class SupplierDocumentRejectDialogComponent {
  // inputs
  readonly open = input(false);
  readonly documentNumber = input<string | null>(null);
  readonly saving = input(false);

  // outputs
  readonly confirm = output<string>();
  readonly cancel = output<void>();

  // internal form state
  protected readonly rejectionNotes = signal('');

  protected readonly isValid = computed(() => this.rejectionNotes().trim().length > 0);

  // Reset the textarea on every false→true transition of [open], mirroring
  // au-job-data-dialog — otherwise a previous rejection's notes would bleed
  // into the next document's dialog.
  constructor() {
    effect(() => {
      if (this.open()) {
        this.rejectionNotes.set('');
      }
    });
  }

  protected onConfirm(): void {
    if (!this.isValid()) return;
    this.confirm.emit(this.rejectionNotes().trim());
  }

  protected onCancel(): void {
    this.cancel.emit();
  }
}
