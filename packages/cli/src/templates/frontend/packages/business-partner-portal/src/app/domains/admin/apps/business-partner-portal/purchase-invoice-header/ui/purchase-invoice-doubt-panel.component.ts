import { Component, input } from '@angular/core';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmCardImports } from '@spartan-ng/helm/card';
import {
  formatReconciliationOperation,
  type DoubtReasonView,
  type ReconciliationView,
} from '../data-access/purchase-invoice-review.derive';

const FIELD_LABEL_KEY = 'business-partner-portal.purchase-invoice-header.';

/**
 * Why the invoice is doubtful and what the second reading did about it: the doubt reasons the
 * preview reports and, when a reconciliation trace exists, each of its actions with the operation,
 * the quoted evidence, the explanation and the outcome the code decided. An action whose arithmetic
 * failed is marked as not applied. Presentational: it computes no amount; the operation is only
 * written out.
 */
@Component({
  selector: 'au-purchase-invoice-doubt-panel',
  imports: [TranslocoDirective, HlmAlertImports, HlmBadgeImports, HlmCardImports],
  providers: [provideTranslocoScope('business-partner-portal')],
  host: { class: 'block empty:hidden' },
  template: `
    <ng-container *transloco="let t; scope: 'business-partner-portal'">
      @if (reasons().length > 0 || reconciliation()) {
        <section
          data-testid="doubt-panel"
          class="gap-3"
          hlmCard
        >
          <div hlmCardHeader>
            <h3 hlmCardTitle>
              {{ t('business-partner-portal.purchase-invoice-header.DoubtPanelTitle') }}
            </h3>
            <p hlmCardDescription>
              {{ t('business-partner-portal.purchase-invoice-header.DoubtPanelDescription') }}
            </p>
          </div>
          <div
            class="flex flex-col gap-4"
            hlmCardContent
          >
            @if (reasons().length > 0) {
              <div class="flex flex-col gap-2">
                <h4 class="text-sm font-medium">
                  {{ t('business-partner-portal.purchase-invoice-header.DoubtReasonsTitle') }}
                </h4>
                @for (reason of reasons(); track $index) {
                  <div
                    data-testid="doubt-reason"
                    hlmAlert
                  >
                    <p hlmAlertDescription>
                      {{
                        t(
                          'business-partner-portal.purchase-invoice-header.DoubtReason.' +
                            reason.code,
                          reason.detail
                        )
                      }}
                    </p>
                  </div>
                }
              </div>
            }

            @if (reconciliation(); as result) {
              <div class="flex flex-col gap-2">
                <h4 class="text-sm font-medium">
                  {{ t('business-partner-portal.purchase-invoice-header.ReconciliationTitle') }}
                </h4>
                <div
                  data-testid="reconciliation-summary"
                  class="text-muted-foreground text-sm"
                >
                  <p>
                    {{
                      result.reconciled
                        ? t(
                            'business-partner-portal.purchase-invoice-header.ReconciliationReconciled'
                          )
                        : t(
                            'business-partner-portal.purchase-invoice-header.ReconciliationNotReconciled'
                          )
                    }}
                  </p>
                  @if (result.humanReviewReason) {
                    <p>
                      {{
                        t(
                          'business-partner-portal.purchase-invoice-header.ReconciliationHumanReview',
                          { reason: result.humanReviewReason }
                        )
                      }}
                    </p>
                  }
                  @if (result.model) {
                    <p>
                      {{
                        t('business-partner-portal.purchase-invoice-header.ReconciliationReader', {
                          model: result.model,
                          promptVersion: result.promptVersion ?? '—',
                        })
                      }}
                    </p>
                  }
                </div>

                @for (action of result.actions; track $index) {
                  <article
                    data-testid="reconciliation-action"
                    class="border-border flex flex-col gap-1.5 rounded-md border p-3 text-sm"
                  >
                    <div class="flex flex-wrap items-center gap-2">
                      <span class="font-medium">
                        {{ t(fieldLabelKey + pascal(action.field)) }}
                      </span>
                      <span
                        hlmBadge
                        variant="outline"
                      >
                        {{
                          t(
                            'business-partner-portal.purchase-invoice-header.ReconciliationKind.' +
                              action.kind
                          )
                        }}
                      </span>
                      <span
                        data-testid="action-outcome"
                        [variant]="action.outcome === 'APPLIED' ? 'default' : 'secondary'"
                        hlmBadge
                      >
                        {{
                          t(
                            'business-partner-portal.purchase-invoice-header.ReconciliationOutcome.' +
                              action.outcome
                          )
                        }}
                      </span>
                    </div>
                    @if (action.kind !== 'confirm') {
                      <p>
                        {{
                          t(
                            'business-partner-portal.purchase-invoice-header.ReconciliationFromTo',
                            { from: action.from ?? '—', to: action.to ?? '—' }
                          )
                        }}
                      </p>
                    } @else {
                      <p>{{ action.to ?? '—' }}</p>
                    }
                    @if (action.operation) {
                      <p class="font-mono">
                        {{ formatOperation(action) }}
                      </p>
                    }
                    @if (action.outcome === 'INVALID_ARITHMETIC') {
                      <div
                        data-testid="not-applied"
                        variant="destructive"
                        hlmAlert
                      >
                        <p hlmAlertDescription>
                          {{
                            t(
                              'business-partner-portal.purchase-invoice-header.ReconciliationNotApplied'
                            )
                          }}
                        </p>
                      </div>
                    }
                    @if (action.evidence.length > 0) {
                      <div>
                        <p class="text-muted-foreground text-xs">
                          {{
                            t(
                              'business-partner-portal.purchase-invoice-header.ReconciliationEvidence'
                            )
                          }}
                        </p>
                        <ul
                          data-testid="action-evidence"
                          class="list-disc pl-5"
                        >
                          @for (quote of action.evidence; track $index) {
                            <li>“{{ quote }}”</li>
                          }
                        </ul>
                      </div>
                    }
                    <p class="text-muted-foreground">{{ action.explanation }}</p>
                  </article>
                }
              </div>
            }
          </div>
        </section>
      }
    </ng-container>
  `,
})
export class PurchaseInvoiceDoubtPanel {
  readonly reasons = input<ReadonlyArray<DoubtReasonView>>([]);
  readonly reconciliation = input<ReconciliationView | null>(null);

  protected readonly fieldLabelKey = FIELD_LABEL_KEY;

  protected pascal(field: string): string {
    return `${field.charAt(0).toUpperCase()}${field.slice(1)}`;
  }

  protected formatOperation(action: ReconciliationView['actions'][number]): string {
    return formatReconciliationOperation(action.operation);
  }
}
