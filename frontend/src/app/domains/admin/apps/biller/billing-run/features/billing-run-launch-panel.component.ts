import { Component, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CurrentAccountService } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePlay, lucideTrash2 } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { toPeriod } from './billing-run-panel.view';

/**
 * The control plane above the runs table: pick a month, pick a cycle, launch it — or delete the
 * month's billing so the demonstration can be repeated (PRD CN-8).
 *
 * Pure `input()` / `output()`: it fetches nothing and navigates nowhere. The generated list owns the
 * calls, the toasts and the confirmation dialog; this component only holds what the operator chose.
 * That is why a refused launch leaves the controls exactly as they were — nothing here is reset by
 * the parent, only the `launching` flag flips.
 */
@Component({
  selector: 'au-billing-run-launch-panel',
  imports: [
    FormsModule,
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmInputImports,
    HlmSelectImports,
  ],
  providers: [provideIcons({ lucidePlay, lucideTrash2 }), provideTranslocoScope('biller')],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'biller'"
      class="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-end"
    >
      @if (canLaunch() || canDelete()) {
        <div class="flex flex-col gap-1">
          <label
            class="text-muted-foreground text-xs"
            for="billing-run-period"
          >
            {{ t('biller.billing-run.Period') }}
          </label>
          <input
            id="billing-run-period"
            class="h-9"
            data-testid="launch-period"
            type="month"
            hlmInput
            [ngModel]="monthValue()"
            (ngModelChange)="monthValue.set($event)"
          />
        </div>
      }

      @if (canLaunch()) {
        <div class="flex flex-col gap-1">
          <label class="text-muted-foreground text-xs">{{ t('biller.billing-run.Cycle') }}</label>
          @if (cycles().length > 0) {
            <hlm-select
              class="w-40"
              data-testid="launch-cycle"
              [ngModel]="cycle()"
              (ngModelChange)="cycle.set($event)"
            >
              <hlm-select-trigger
                class="h-9 w-full"
                size="sm"
              >
                <hlm-select-value [placeholder]="t('Select')" />
              </hlm-select-trigger>
              <hlm-select-content *hlmSelectPortal>
                <hlm-select-group>
                  @for (option of cycles(); track option) {
                    <hlm-select-item [value]="option">{{ option }}</hlm-select-item>
                  }
                </hlm-select-group>
              </hlm-select-content>
            </hlm-select>
          } @else {
            <p
              class="text-muted-foreground max-w-xs text-sm"
              data-testid="no-cycle-message"
            >
              {{ t('biller.billing-run.NoCycleToBill') }}
            </p>
          }
        </div>

        <button
          data-testid="launch-button"
          hlmBtn
          size="sm"
          type="button"
          [disabled]="launchDisabled()"
          (click)="onLaunch()"
        >
          <ng-icon
            name="lucidePlay"
            class="sm:mr-1"
          />
          {{ t('biller.billing-run.Launch') }}
        </button>
      }

      @if (canDelete()) {
        <button
          data-testid="delete-month-button"
          hlmBtn
          size="sm"
          type="button"
          variant="outline"
          [disabled]="!period()"
          (click)="onDelete()"
        >
          <ng-icon
            name="lucideTrash2"
            class="sm:mr-1"
          />
          {{ t('biller.billing-run.DeleteMonth') }}
        </button>
      }
    </div>
  `,
})
export class BillingRunLaunchPanelComponent {
  /** Distinct billing cycles present in the customer master; empty means there is nothing to bill. */
  readonly cycles = input.required<string[]>();
  /** True while a launch is awaiting its answer, so a second press cannot double-launch. */
  readonly launching = input(false);

  readonly launch = output<{ period: string; cycle: string }>();
  readonly deleteMonth = output<{ period: string }>();

  private readonly account = inject(CurrentAccountService);

  // Affordance only: the backend refuses the operation regardless (@Auth on the resolver).
  protected readonly canLaunch = computed(() =>
    this.account.hasPermission('biller.billingRun.launch'),
  );
  protected readonly canDelete = computed(() =>
    this.account.hasPermission('biller.billingRun.cancel'),
  );

  /** What the `<input type="month">` holds, `YYYY-MM`. */
  readonly monthValue = signal('');
  /** The month as the engine takes it, `AAAAMM`; empty while the control is empty or half-typed. */
  readonly period = computed(() => toPeriod(this.monthValue()));

  /**
   * One cycle in the master → preselected, so the operator has one decision instead of two. Several
   * → none, because guessing which population to bill is worse than asking.
   */
  readonly cycle = linkedSignal<string[], string>({
    source: this.cycles,
    computation: (cycles, previous) =>
      previous?.value && cycles.includes(previous.value)
        ? previous.value
        : cycles.length === 1
          ? cycles[0]
          : '',
  });

  protected readonly launchDisabled = computed(
    () => this.launching() || !this.period() || !this.cycle(),
  );

  protected onLaunch(): void {
    if (this.launchDisabled()) return;
    this.launch.emit({ period: this.period(), cycle: this.cycle() });
  }

  protected onDelete(): void {
    if (!this.period()) return;
    this.deleteMonth.emit({ period: this.period() });
  }
}
