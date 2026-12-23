import { Component, linkedSignal, model, output, signal } from '@angular/core';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { finalize, from, switchMap } from 'rxjs';
import { injectAgentManagerApi, type AgentVersion } from '../data-access/agent-manager.fetcher';
import { injectAgentErrorText } from '../data-access/agent-manager.format';

/** Sends the text of an exported `.agent` file; the API makes a draft of it. */
@Component({
  selector: 'au-agent-version-import-dialog',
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
            <h3 hlmDialogTitle>{{ t('tools.agent.ImportTitle') }}</h3>
            <p hlmDialogDescription>{{ t('tools.agent.ImportMessage') }}</p>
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
              for="agent-import-file"
              hlmFieldLabel
            >
              {{ t('tools.agent.File') }}
            </label>
            <input
              id="agent-import-file"
              type="file"
              accept=".agent"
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
              (click)="importFile()"
            >
              @if (saving()) {
                <hlm-spinner />
              }
              {{ t('tools.agent.Import') }}
            </button>
          </hlm-dialog-footer>
        </hlm-dialog-content>
      </hlm-dialog>
    </ng-container>
  `,
})
export class AgentVersionImportDialogComponent {
  // injections
  private readonly api = injectAgentManagerApi();
  private readonly errorText = injectAgentErrorText();

  // inputs
  readonly open = model(false);

  // outputs
  readonly imported = output<AgentVersion>();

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

  protected importFile(): void {
    this.saving.set(true);
    this.failure.set(null);
    from(this.file()!.text())
      .pipe(
        switchMap((content) => this.api.importVersion(content)),
        finalize(() => this.saving.set(false)),
      )
      .subscribe({
        next: (draft) => {
          this.open.set(false);
          this.imported.emit(draft);
        },
        error: (error: unknown) => this.failure.set(this.errorText(error)),
      });
  }
}
