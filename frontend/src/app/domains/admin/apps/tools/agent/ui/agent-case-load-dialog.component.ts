import { Component, inject, linkedSignal, model, output, signal } from '@angular/core';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { finalize, from, switchMap } from 'rxjs';
import { injectAgentManagerApi } from '../data-access/agent-manager.fetcher';
import { injectAgentErrorText } from '../data-access/agent-manager.format';

/** Sends the text of a file of hand-written test cases; the API loads all of them or none. */
@Component({
  selector: 'au-agent-case-load-dialog',
  imports: [
    TranslocoDirective,
    HlmAlertImports,
    HlmButtonImports,
    HlmDialogImports,
    HlmFieldImports,
    HlmInputImports,
    HlmSpinnerImports,
  ],
  providers: [provideTranslocoScope('tools')],
  template: `
    <ng-container *transloco="let t; scope: 'tools'">
      <hlm-dialog
        [state]="open() ? 'open' : 'closed'"
        (closed)="open.set(false)"
      >
        <hlm-dialog-content *hlmDialogPortal="let ctx">
          <hlm-dialog-header>
            <h3 hlmDialogTitle>{{ t('tools.agent.LoadCases') }}</h3>
            <p hlmDialogDescription>{{ t('tools.agent.LoadCasesMessage') }}</p>
          </hlm-dialog-header>

          @if (failure(); as message) {
            <div
              hlmAlert
              variant="destructive"
            >
              <p hlmAlertDescription>{{ message }}</p>
            </div>
          }

          <hlm-field>
            <label
              for="agent-case-file"
              hlmFieldLabel
            >
              {{ t('tools.agent.File') }}
            </label>
            <input
              id="agent-case-file"
              type="file"
              accept=".json,.yaml,.yml"
              hlmInput
              (change)="onFile($event)"
            />
          </hlm-field>

          <hlm-dialog-footer>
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
              [disabled]="!file() || saving()"
              hlmBtn
              (click)="load()"
            >
              @if (saving()) {
                <hlm-spinner />
              }
              {{ t('tools.agent.Load') }}
            </button>
          </hlm-dialog-footer>
        </hlm-dialog-content>
      </hlm-dialog>
    </ng-container>
  `,
})
export class AgentCaseLoadDialogComponent {
  // injections
  private readonly api = injectAgentManagerApi();
  private readonly errorText = injectAgentErrorText();
  private readonly transloco = inject(TranslocoService);

  // inputs
  readonly open = model(false);

  // outputs
  readonly loaded = output<void>();

  // state: each opening starts clean
  protected readonly saving = signal(false);
  protected readonly file = linkedSignal<boolean, File | null>({
    source: this.open,
    computation: () => null,
  });
  protected readonly failure = linkedSignal<boolean, string | null>({
    source: this.open,
    computation: () => null,
  });

  protected onFile(event: Event): void {
    this.file.set((event.target as HTMLInputElement).files?.[0] ?? null);
    this.failure.set(null);
  }

  protected load(): void {
    this.saving.set(true);
    this.failure.set(null);
    from(this.file()!.text())
      .pipe(
        switchMap((content) => this.api.loadCases(content)),
        finalize(() => this.saving.set(false)),
      )
      .subscribe({
        next: () => {
          toast.success(this.transloco.translate('tools.agent.CasesLoaded'));
          this.open.set(false);
          this.loaded.emit();
        },
        error: (error: unknown) => this.failure.set(this.errorText(error)),
      });
  }
}
