import { Component, input } from '@angular/core';
import { formatIsoDateTime, StatusBadge, type StatusColorMap } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmCollapsibleImports } from '@spartan-ng/helm/collapsible';
import { PurchaseInvoiceHeaderStateBadge } from './purchase-invoice-header-state-badge.component';
import { type PurchaseInvoiceTimelineEntry } from './purchase-invoice-header-timeline.view';

/** Result of one rules-engine action, as the engine records it in the decision. */
/** `excluded` is amber, never red: the action did not run, so nothing failed. */
const ACTION_STATUS_COLORS: StatusColorMap = {
  succeeded: 'green',
  failed: 'red',
  excluded: 'amber',
};

/**
 * One list, newest first, of everything that happened to an invoice: its state moves, its trace
 * events and what the rules engine decided. A decision shows its actions and, in a collapsible
 * closed by default, why: every evaluated rule with its conditions. Presentational only: the merge and the order come from
 * `buildPurchaseInvoiceTimeline`.
 */
@Component({
  selector: 'au-purchase-invoice-header-timeline',
  imports: [
    TranslocoDirective,
    StatusBadge,
    PurchaseInvoiceHeaderStateBadge,
    HlmCollapsibleImports,
  ],
  providers: [provideTranslocoScope('business-partner-portal')],
  template: `
    <ng-container *transloco="let t; scope: 'business-partner-portal'">
      @if (entries().length === 0) {
        <p class="text-muted-foreground text-sm">
          {{ t('business-partner-portal.purchase-invoice-header.TimelineEmpty') }}
        </p>
      } @else {
        <ol class="divide-border divide-y">
          @for (entry of entries(); track entry.id) {
            <li
              data-testid="timeline-entry"
              class="flex flex-col gap-1 py-3 text-sm first:pt-0 last:pb-0"
            >
              <div class="text-muted-foreground flex flex-wrap items-center gap-x-2 text-xs">
                <time>{{ formatAt(entry.at) }}</time>
                <span aria-hidden="true">·</span>
                <span class="inline-flex items-center gap-1">
                  @if (entry.author; as author) {
                    @if (author.name) {
                      <span
                        data-testid="timeline-author-name"
                        class="text-foreground"
                      >
                        {{ author.name }}
                      </span>
                    } @else if (!author.username) {
                      {{ t('business-partner-portal.purchase-invoice-header.TimelineUser') }}
                    }
                    @if (author.username) {
                      <span data-testid="timeline-author-username">{{ author.username }}</span>
                    }
                  } @else {
                    {{ t('business-partner-portal.purchase-invoice-header.TimelineSystem') }}
                  }
                </span>
              </div>

              @if (entry.kind === 'state') {
                <div class="flex flex-wrap items-center gap-2">
                  @if (entry.fromState; as from) {
                    <au-purchase-invoice-header-state-badge
                      [nameI18n]="from.nameI18n"
                      [translatedLocales]="from.translatedLocales"
                      [color]="from.color"
                    />
                    <span aria-hidden="true">→</span>
                  } @else {
                    <span class="text-muted-foreground">
                      {{ t('business-partner-portal.purchase-invoice-header.TimelineEntered') }}
                    </span>
                  }
                  <au-purchase-invoice-header-state-badge
                    [nameI18n]="entry.toState.nameI18n"
                    [translatedLocales]="entry.toState.translatedLocales"
                    [color]="entry.toState.color"
                  />
                  <span class="text-muted-foreground text-xs">
                    @if (entry.isAutomatic) {
                      {{ t('business-partner-portal.purchase-invoice-header.TimelineAutomatic') }}
                    } @else {
                      {{ t('business-partner-portal.purchase-invoice-header.TimelineManual') }}
                    }
                  </span>
                </div>
              } @else if (entry.kind === 'trace') {
                <span class="font-medium">
                  {{
                    t('business-partner-portal.purchase-invoice-trace.EventType.' + entry.eventType)
                  }}
                </span>
              } @else {
                <span
                  data-testid="decision-title"
                  class="font-medium"
                >
                  {{
                    t(
                      'business-partner-portal.purchase-invoice-header.TimelineDecision.' +
                        entry.entityType
                    )
                  }}
                </span>
                @if (entry.isNoRuleMatched) {
                  <p class="text-muted-foreground">
                    {{ t('business-partner-portal.purchase-invoice-header.TimelineNoRuleMatched') }}
                  </p>
                } @else {
                  <ul class="flex flex-col gap-2">
                    @for (action of entry.actions; track $index) {
                      <li
                        data-testid="decision-action"
                        class="flex flex-col gap-1"
                      >
                        <div class="flex flex-wrap items-center gap-2">
                          <span>{{ action.ruleName }}</span>
                          <code class="bg-muted rounded px-1.5 py-0.5 text-xs">
                            {{ action.actionTypeCode }}
                          </code>
                          <au-status-badge
                            [status]="action.status"
                            [colors]="actionStatusColors"
                            prefix="business-partner-portal.purchase-invoice-header.TimelineStatus"
                          />
                        </div>
                        @if (action.parameters.length > 0) {
                          <dl class="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-xs">
                            @for (parameter of action.parameters; track parameter.key) {
                              <div class="flex gap-1">
                                <dt>{{ parameter.key }}:</dt>
                                <dd class="text-foreground">{{ parameter.value }}</dd>
                              </div>
                            }
                          </dl>
                        }
                        @if (action.errorMessage) {
                          <p
                            role="alert"
                            class="text-destructive text-xs"
                          >
                            {{ action.errorMessage }}
                          </p>
                        }
                      </li>
                    }
                  </ul>
                }
                <hlm-collapsible>
                  <button
                    class="text-muted-foreground hover:text-foreground focus-visible:ring-ring rounded text-xs underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:outline-none"
                    hlmCollapsibleTrigger
                  >
                    {{ t('business-partner-portal.purchase-invoice-header.TimelineWhy') }}
                  </button>
                  <hlm-collapsible-content class="pt-2">
                    <ul class="flex flex-col gap-3 text-xs">
                      @for (reason of entry.reasons; track $index) {
                        <li class="flex flex-col gap-1">
                          <div class="flex flex-wrap items-center gap-2">
                            <span class="text-foreground font-medium">{{ reason.ruleName }}</span>
                            <span class="text-muted-foreground">
                              @if (reason.isMatched) {
                                {{
                                  t(
                                    'business-partner-portal.purchase-invoice-header.TimelineRuleMatched'
                                  )
                                }}
                              } @else {
                                {{
                                  t(
                                    'business-partner-portal.purchase-invoice-header.TimelineRuleNotMatched'
                                  )
                                }}
                              }
                            </span>
                          </div>
                          <ul class="text-muted-foreground flex flex-col gap-1">
                            @for (condition of reason.conditions; track $index) {
                              <li class="flex flex-wrap items-center gap-x-2">
                                <code class="bg-muted rounded px-1.5 py-0.5">
                                  {{ condition.fieldCode }}
                                </code>
                                <span>{{ condition.operatorCode }}</span>
                                <span class="text-foreground">{{ condition.operand }}</span>
                                <span aria-hidden="true">·</span>
                                <span>
                                  {{
                                    t(
                                      'business-partner-portal.purchase-invoice-header.TimelineFact'
                                    )
                                  }}:
                                  @if (condition.hasFact) {
                                    <span class="text-foreground">{{ condition.fact }}</span>
                                  } @else {
                                    {{
                                      t(
                                        'business-partner-portal.purchase-invoice-header.TimelineFactUnresolved'
                                      )
                                    }}
                                  }
                                </span>
                                <span aria-hidden="true">·</span>
                                <span class="text-foreground">
                                  {{
                                    t(
                                      'business-partner-portal.purchase-invoice-header.TimelineOutcome.' +
                                        condition.outcome
                                    )
                                  }}
                                </span>
                                @if (condition.errorMessage) {
                                  <span class="text-destructive">{{ condition.errorMessage }}</span>
                                }
                              </li>
                            }
                          </ul>
                        </li>
                      }
                    </ul>
                  </hlm-collapsible-content>
                </hlm-collapsible>
              }
            </li>
          }
        </ol>
      }
    </ng-container>
  `,
})
export class PurchaseInvoiceHeaderTimeline {
  readonly entries = input.required<PurchaseInvoiceTimelineEntry[]>();

  protected readonly actionStatusColors = ACTION_STATUS_COLORS;
  protected readonly formatAt = formatIsoDateTime;
}
