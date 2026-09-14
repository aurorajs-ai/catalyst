import { Component, computed, inject, input, output } from '@angular/core';
import { CurrentAccountService } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck, lucideFlaskConical, lucideRefreshCw } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { type BillerBillingRunError } from '@src/src/app/aurora.types';

/**
 * The run's errors, one row per dead-lettered customer, with a retry that re-enqueues that
 * customer alone (BR-BILLER-011). Resolved rows stay listed, marked and below the open ones:
 * this panel is the only place the resolved history is visible, since the cross-run list is
 * no longer reachable from the menu.
 *
 * A customer whose simulated-failure switch is on is labelled as a demonstration failure, so a
 * failure produced by a demo control is never read as a real billing incident. This carries
 * BR-BILLER-005's labelling obligation from the customer form onto the screen that shows what the
 * switch produced.
 */
@Component({
  selector: 'au-billing-run-errors',
  imports: [TranslocoDirective, NgIcon, HlmButtonImports],
  providers: [
    provideIcons({ lucideRefreshCw, lucideFlaskConical, lucideCheck }),
    provideTranslocoScope('biller'),
  ],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'biller'"
      class="space-y-3"
    >
      <h3 class="text-base font-semibold">{{ t('biller.billing-run.Errors') }}</h3>

      @if (errors().length === 0) {
        <p
          data-testid="errors-empty"
          class="text-muted-foreground text-sm"
        >
          {{ t('biller.billing-run.NoErrors') }}
        </p>
      } @else {
        <ul class="space-y-2">
          @for (error of sortedErrors(); track error.id) {
            <li
              data-testid="error-row"
              class="flex flex-wrap items-start justify-between gap-3 rounded-md border p-3"
              [attr.data-stage]="error.stage"
              [attr.data-resolved]="error.isResolved"
            >
              <div class="min-w-0 space-y-1">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="text-sm font-medium">
                    {{ error.customer?.code }} — {{ error.customer?.name }}
                    {{ error.customer?.surname }}
                  </span>
                  @if (error.isResolved) {
                    <span
                      data-testid="error-resolved"
                      class="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
                    >
                      <ng-icon
                        name="lucideCheck"
                        class="text-[1em]"
                      />
                      {{ t('biller.billing-run.ResolvedError') }}
                    </span>
                  }
                  @if (error.customer?.isBillingFailureSimulated) {
                    <span
                      data-testid="error-simulated"
                      class="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800 dark:bg-amber-500/20 dark:text-amber-300"
                    >
                      <ng-icon
                        name="lucideFlaskConical"
                        class="text-[1em]"
                      />
                      {{ t('biller.billing-run.SimulatedFailure') }}
                    </span>
                  }
                </div>
                <p class="text-muted-foreground text-xs">
                  {{ t('biller.billing-run-error.Stage') }}:
                  {{ t('biller.billing-run-error.Stage.' + error.stage) }} ·
                  {{ t('biller.billing-run-error.Attempts') }}: {{ error.attempts }}
                </p>
                <p class="text-destructive text-xs break-words">{{ error.error }}</p>
              </div>

              @if (canRetry() && !error.isResolved && error.customerId) {
                <button
                  data-testid="error-retry"
                  type="button"
                  hlmBtn
                  size="sm"
                  variant="outline"
                  (click)="retry.emit({ customerId: error.customerId })"
                >
                  <ng-icon
                    name="lucideRefreshCw"
                    class="sm:mr-1"
                  />
                  {{ t('biller.billing-run.Retry') }}
                </button>
              }
            </li>
          }
        </ul>
      }
    </div>
  `,
})
export class BillingRunErrorsComponent {
  readonly errors = input.required<BillerBillingRunError[]>();

  /**
   * Still-open errors first: they are what the operator can act on, and the resolved ones are
   * history below them. Stable within each group, so the caller's own order survives.
   */
  protected readonly sortedErrors = computed(() => [
    ...this.errors().filter((error) => !error.isResolved),
    ...this.errors().filter((error) => error.isResolved),
  ]);

  readonly retry = output<{ customerId: string }>();

  private readonly account = inject(CurrentAccountService);

  // Affordance only: `@Auth` on the resolver remains the authorization boundary.
  protected readonly canRetry = computed(() =>
    this.account.hasPermission('biller.billingRun.retryCustomer'),
  );
}
