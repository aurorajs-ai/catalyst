import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { CurrentAccountService, StatusBadge, type StatusColorMap } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideRefreshCw, lucideTriangleAlert } from '@ng-icons/lucide';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { finalize } from 'rxjs';
import { injectAgentManagerApi, type AgentMajor } from '../data-access/agent-manager.fetcher';
import { injectAgentErrorText } from '../data-access/agent-manager.format';

/** State of the active version of one major version, with the button that checks it again. */
@Component({
  selector: 'au-agent-major-state',
  imports: [
    DatePipe,
    TranslocoDirective,
    NgIcon,
    StatusBadge,
    HlmAlertImports,
    HlmButtonImports,
    HlmSpinnerImports,
  ],
  providers: [
    provideTranslocoScope('tools'),
    provideIcons({ lucideRefreshCw, lucideTriangleAlert }),
  ],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'tools'"
      class="space-y-3"
    >
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-2 text-sm">
          @if (major().state; as state) {
            <au-status-badge
              [colors]="stateColors"
              [status]="state"
              prefix="tools.agent.State"
            />
          }
          <span class="text-muted-foreground">
            @if (major().checkedAt; as checkedAt) {
              {{ t('tools.agent.CheckedAt') }} {{ checkedAt | date: 'dd-MM-yyyy HH:mm' }}
            } @else {
              {{ t('tools.agent.NeverChecked') }}
            }
          </span>
        </div>
        @if (canCheck()) {
          <button
            type="button"
            [disabled]="checking()"
            hlmBtn
            size="sm"
            variant="outline"
            (click)="check()"
          >
            @if (checking()) {
              <hlm-spinner />
            } @else {
              <ng-icon name="lucideRefreshCw" />
            }
            {{ t('tools.agent.CheckAgain') }}
          </button>
        }
      </div>

      @if (major().stateMessage; as message) {
        <p class="text-destructive text-sm">{{ message }}</p>
      }
      @if (major().modelRetiresAt || major().modelWarning) {
        <div hlmAlert>
          <ng-icon name="lucideTriangleAlert" />
          <h4 hlmAlertTitle>{{ t('tools.agent.ModelWarning') }}</h4>
          <div hlmAlertDescription>
            @if (major().modelRetiresAt; as retiresAt) {
              <p>
                {{ t('tools.agent.ModelRetiresAt') }}
                {{ retiresAt | date: 'dd-MM-yyyy' : 'UTC' }}
              </p>
            }
            @if (major().modelWarning; as warning) {
              <p>{{ warning }}</p>
            }
          </div>
        </div>
      }
      @if (failure(); as message) {
        <div
          data-testid="check-error"
          hlmAlert
          variant="destructive"
        >
          <p hlmAlertDescription>{{ message }}</p>
        </div>
      }
    </div>
  `,
})
export class AgentMajorStateComponent {
  // injections
  private readonly account = inject(CurrentAccountService);
  private readonly api = injectAgentManagerApi();
  private readonly errorText = injectAgentErrorText();

  // inputs
  readonly major = input.required<AgentMajor>();

  // outputs
  readonly checked = output<AgentMajor>();

  // state
  protected readonly stateColors: StatusColorMap = { READY: 'green', ERROR: 'red' };
  protected readonly checking = signal(false);
  // A refusal belongs to the major version that was checked.
  protected readonly failure = linkedSignal<string, string | null>({
    source: () => this.major().id,
    computation: () => null,
  });
  protected readonly canCheck = computed(() =>
    this.account.hasPermission('tools.agentMajor.checkState'),
  );

  protected check(): void {
    this.checking.set(true);
    this.failure.set(null);
    this.api
      .checkState(this.major().id)
      .pipe(finalize(() => this.checking.set(false)))
      .subscribe({
        next: (major) => this.checked.emit(major),
        error: (error: unknown) => this.failure.set(this.errorText(error)),
      });
  }
}
