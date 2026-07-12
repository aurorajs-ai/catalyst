import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideAlertTriangle } from '@ng-icons/lucide';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import type { QueueManagerJobJson } from '../../queue-manager.types';

export type JobDialogMode = 'duplicate' | 'edit';

export interface JobDialogResult {
  mode: JobDialogMode;
  name: string;
  data: unknown;
  opts: unknown;
}

function tryParseJson(value: string): { ok: true; value: unknown } | { ok: false; error: string } {
  try {
    return { ok: true, value: JSON.parse(value) };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

@Component({
  selector: 'au-job-data-dialog',
  imports: [
    FormsModule,
    TranslocoDirective,
    NgIcon,
    HlmDialogImports,
    HlmButtonImports,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    HlmSpinnerImports,
    HlmAlertImports,
  ],
  providers: [provideIcons({ lucideAlertTriangle }), provideTranslocoScope('queue-manager')],
  template: `
    <hlm-dialog
      [state]="open() ? 'open' : 'closed'"
      (closed)="onCancel()"
    >
      <hlm-dialog-content
        *hlmDialogPortal="let ctx"
        class="max-h-[90vh] overflow-y-auto sm:max-w-2xl"
      >
        <ng-container *transloco="let t; scope: 'queue-manager'">
          <hlm-dialog-header>
            <h3 hlmDialogTitle>
              {{
                mode() === 'duplicate'
                  ? t('queue-manager.job.DuplicateTitle')
                  : t('queue-manager.job.EditDataTitle')
              }}
            </h3>
            <p hlmDialogDescription>
              {{
                mode() === 'duplicate'
                  ? t('queue-manager.job.DuplicateDescription')
                  : t('queue-manager.job.EditDataDescription')
              }}
            </p>
          </hlm-dialog-header>

          <!-- SAP inbox-bypass warning (D7) -->
          <div
            class="mb-4"
            hlmAlert
            variant="destructive"
          >
            <ng-icon name="lucideAlertTriangle" />
            <h4 hlmAlertTitle>{{ t('queue-manager.job.InboxBypassTitle') }}</h4>
            <p hlmAlertDescription>{{ t('queue-manager.job.InboxBypassWarning') }}</p>
          </div>

          <div class="space-y-4">
            <!-- Job name (duplicate mode only) -->
            @if (mode() === 'duplicate') {
              <hlm-field>
                <label
                  hlmLabel
                  for="jobName"
                >
                  {{ t('queue-manager.job.Name') }}
                </label>
                <input
                  id="jobName"
                  class="w-full"
                  [ngModel]="nameValue()"
                  hlmInput
                  (ngModelChange)="nameValue.set($event)"
                />
              </hlm-field>
            }

            <!-- Data JSON -->
            <hlm-field>
              <label
                hlmLabel
                for="jobData"
              >
                {{ t('queue-manager.job.Data') }}
              </label>
              <textarea
                id="jobData"
                class="h-40 w-full resize-y font-mono text-xs"
                [ngModel]="dataJson()"
                hlmInput
                (ngModelChange)="dataJson.set($event)"
              ></textarea>
              @if (dataError()) {
                <p class="text-destructive text-xs">{{ dataError() }}</p>
              }
            </hlm-field>

            <!-- Options JSON (duplicate mode only) -->
            @if (mode() === 'duplicate') {
              <hlm-field>
                <label
                  hlmLabel
                  for="jobOpts"
                >
                  {{ t('queue-manager.job.Options') }}
                </label>
                <textarea
                  id="jobOpts"
                  class="h-24 w-full resize-y font-mono text-xs"
                  [ngModel]="optsJson()"
                  hlmInput
                  (ngModelChange)="optsJson.set($event)"
                ></textarea>
                @if (optsError()) {
                  <p class="text-destructive text-xs">{{ optsError() }}</p>
                }
              </hlm-field>
            }
          </div>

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
              (click)="onSave()"
            >
              @if (saving()) {
                <hlm-spinner class="mr-2 text-sm" />
              }
              {{ mode() === 'duplicate' ? t('queue-manager.job.Duplicate') : t('Save') }}
            </button>
          </hlm-dialog-footer>
        </ng-container>
      </hlm-dialog-content>
    </hlm-dialog>
  `,
})
export class JobDataDialogComponent {
  private readonly transloco = inject(TranslocoService);

  // inputs
  readonly open = input(false);
  readonly mode = input<JobDialogMode>('duplicate');
  readonly job = input<QueueManagerJobJson | null>(null);
  readonly saving = input(false);

  // outputs
  readonly save = output<JobDialogResult>();
  readonly cancel = output<void>();

  // internal form state — seeded from job input
  protected readonly nameValue = signal('');
  protected readonly dataJson = signal('{}');
  protected readonly optsJson = signal('{}');

  // parse-time errors
  protected readonly dataError = signal('');
  protected readonly optsError = signal('');

  // Seed the form on every false→true transition of [open] so that re-opening
  // the dialog with the SAME job reference always starts from canonical values
  // (the [job] effect approach only fires on reference change, letting edits
  // bleed into subsequent opens of the same job).
  constructor() {
    effect(() => {
      const isOpen = this.open();
      const job = this.job();
      if (isOpen && job) {
        this.seed(job);
      }
    });
  }

  // Seeds editable form state from the given job.
  seed(job: QueueManagerJobJson): void {
    this.nameValue.set(job.name);
    this.dataJson.set(JSON.stringify(job.data ?? {}, null, 2));
    this.optsJson.set(JSON.stringify(job.opts ?? {}, null, 2));
    this.dataError.set('');
    this.optsError.set('');
  }

  protected readonly isValid = computed(() => {
    const dataResult = tryParseJson(this.dataJson());
    const optsResult = this.mode() === 'duplicate' ? tryParseJson(this.optsJson()) : { ok: true };
    return (
      dataResult.ok && optsResult.ok && (this.mode() === 'edit' || this.nameValue().trim() !== '')
    );
  });

  protected onSave(): void {
    const dataResult = tryParseJson(this.dataJson());
    if (!dataResult.ok) {
      this.dataError.set(dataResult.error);
      return;
    }
    this.dataError.set('');

    let opts: unknown = undefined;
    if (this.mode() === 'duplicate') {
      const optsResult = tryParseJson(this.optsJson());
      if (!optsResult.ok) {
        this.optsError.set(optsResult.error);
        return;
      }
      this.optsError.set('');
      opts = optsResult.value;
    }

    this.save.emit({
      mode: this.mode(),
      name: this.nameValue(),
      data: dataResult.value,
      opts,
    });
  }

  protected onCancel(): void {
    this.cancel.emit();
  }
}
