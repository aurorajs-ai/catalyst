import { Component, input } from '@angular/core';
import { formatIsoDateTime, StatusBadge, type StatusColorMap } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { PurchaseInvoiceHeaderStateBadge } from './purchase-invoice-header-state-badge.component';
import { type PurchaseInvoiceTimelineEntry } from './purchase-invoice-header-timeline.view';

/** Result of one rules-engine action, as the recorder stores it in the trace detail. */
/** `excluded` is amber, never red: the action did not run, so nothing failed. */
const ACTION_STATUS_COLORS: StatusColorMap = {
  succeeded: 'green',
  failed: 'red',
  excluded: 'amber',
};

/**
 * One list, newest first, of everything that happened to an invoice: its state moves and its
 * trace events. Presentational only: the merge and the order come from
 * `buildPurchaseInvoiceTimeline`.
 */
@Component({
  selector: 'au-purchase-invoice-header-timeline',
  imports: [TranslocoDirective, StatusBadge, PurchaseInvoiceHeaderStateBadge],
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
              } @else {
                <div class="flex flex-wrap items-center gap-2">
                  <span class="font-medium">
                    {{
                      t(
                        'business-partner-portal.purchase-invoice-trace.EventType.' +
                          entry.eventType
                      )
                    }}
                  </span>
                  @if (entry.ruleName) {
                    <span>{{ entry.ruleName }}</span>
                  }
                  @if (entry.actionTypeCode) {
                    <code class="bg-muted rounded px-1.5 py-0.5 text-xs">
                      {{ entry.actionTypeCode }}
                    </code>
                  }
                  @if (entry.status) {
                    <au-status-badge
                      [status]="entry.status"
                      [colors]="actionStatusColors"
                      prefix="business-partner-portal.purchase-invoice-header.TimelineStatus"
                    />
                  }
                </div>
                @if (entry.parameters.length > 0) {
                  <dl class="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-xs">
                    @for (parameter of entry.parameters; track parameter.key) {
                      <div class="flex gap-1">
                        <dt>{{ parameter.key }}:</dt>
                        <dd class="text-foreground">{{ parameter.value }}</dd>
                      </div>
                    }
                  </dl>
                }
                @if (entry.errorMessage) {
                  <p
                    role="alert"
                    class="text-destructive text-xs"
                  >
                    {{ entry.errorMessage }}
                  </p>
                }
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
