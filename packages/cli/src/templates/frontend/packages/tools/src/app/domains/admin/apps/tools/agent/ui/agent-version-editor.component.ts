import { Component, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { applyEach, form, FormField, readonly, required, submit } from '@angular/forms/signals';
import { CurrentAccountService, StatusBadge, type StatusColorMap } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowLeft } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import { finalize } from 'rxjs';
import {
  descriptionEntries,
  descriptionRecord,
  inputFieldRows,
} from '../data-access/agent-manager.derive';
import {
  injectAgentManagerApi,
  type AgentMajor,
  type AgentVersion,
} from '../data-access/agent-manager.fetcher';
import { injectAgentErrorText } from '../data-access/agent-manager.format';

const contentOf = (version: AgentVersion) => ({
  provider: version.provider,
  model: version.model,
  effort: version.effort,
  maxTokens: version.maxTokens as number | null,
  systemPrompt: version.systemPrompt,
  messageTemplate: version.messageTemplate,
  descriptions: descriptionEntries(version.descriptions),
});

/** The whole content of a version: editable for a draft, read only otherwise. */
@Component({
  selector: 'au-agent-version-editor',
  imports: [
    FormField,
    TranslocoDirective,
    NgIcon,
    StatusBadge,
    HlmAlertImports,
    HlmButtonImports,
    HlmCardImports,
    HlmFieldImports,
    HlmInputImports,
    HlmSpinnerImports,
    HlmTableImports,
    HlmTextareaImports,
  ],
  providers: [provideTranslocoScope('tools'), provideIcons({ lucideArrowLeft })],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'tools'"
      class="space-y-3"
    >
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <h2 class="text-lg font-semibold">
            {{ t('tools.agent.Version') }} {{ major().number }}.{{ version().minor }}
          </h2>
          <au-status-badge
            [colors]="statusColors"
            [status]="version().status"
            prefix="tools.agent.VersionStatus"
          />
        </div>
        <div class="flex items-center gap-2">
          <button
            type="button"
            hlmBtn
            size="sm"
            variant="outline"
            (click)="back.emit()"
          >
            <ng-icon name="lucideArrowLeft" />
            {{ t('tools.agent.BackToVersions') }}
          </button>
          @if (editable()) {
            <button
              type="submit"
              [disabled]="!isDirty() || signalForm().invalid() || saving()"
              form="agent-version-form"
              hlmBtn
              size="sm"
            >
              @if (saving()) {
                <hlm-spinner />
              }
              {{ t('tools.agent.SaveDraft') }}
            </button>
          }
        </div>
      </div>

      @if (!editable() && version().status !== 'DRAFT') {
        <p class="text-muted-foreground text-sm">{{ t('tools.agent.ReadOnlyVersion') }}</p>
      }
      @if (failure(); as message) {
        <div
          hlmAlert
          variant="destructive"
        >
          <p hlmAlertDescription>{{ message }}</p>
        </div>
      }

      <form
        id="agent-version-form"
        class="grid grid-cols-1 gap-3 lg:grid-cols-3"
        novalidate
        (submit)="$event.preventDefault(); save()"
      >
        <section
          class="lg:col-span-2"
          hlmCard
        >
          <div
            class="space-y-4"
            hlmCardContent
          >
            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <hlm-field>
                <label
                  for="agent-version-provider"
                  hlmFieldLabel
                >
                  {{ t('tools.agent.Provider') }}
                </label>
                <input
                  id="agent-version-provider"
                  [formField]="signalForm.provider"
                  hlmInput
                />
              </hlm-field>
              <hlm-field>
                <label
                  for="agent-version-model"
                  hlmFieldLabel
                >
                  {{ t('tools.agent.Model') }}
                </label>
                <input
                  id="agent-version-model"
                  [formField]="signalForm.model"
                  hlmInput
                />
              </hlm-field>
              <hlm-field>
                <label
                  for="agent-version-effort"
                  hlmFieldLabel
                >
                  {{ t('tools.agent.Effort') }}
                </label>
                <input
                  id="agent-version-effort"
                  [formField]="signalForm.effort"
                  hlmInput
                />
              </hlm-field>
              <hlm-field>
                <label
                  for="agent-version-maxTokens"
                  hlmFieldLabel
                >
                  {{ t('tools.agent.MaxTokens') }}
                </label>
                <input
                  id="agent-version-maxTokens"
                  type="number"
                  [formField]="signalForm.maxTokens"
                  step="1"
                  hlmInput
                />
              </hlm-field>
            </div>
            <hlm-field>
              <label
                for="agent-version-systemPrompt"
                hlmFieldLabel
              >
                {{ t('tools.agent.SystemPrompt') }}
              </label>
              <textarea
                id="agent-version-systemPrompt"
                class="max-h-96 font-mono"
                [formField]="signalForm.systemPrompt"
                hlmTextarea
              ></textarea>
            </hlm-field>
            <hlm-field>
              <label
                for="agent-version-messageTemplate"
                hlmFieldLabel
              >
                {{ t('tools.agent.MessageTemplate') }}
              </label>
              <textarea
                id="agent-version-messageTemplate"
                class="max-h-96 font-mono"
                [formField]="signalForm.messageTemplate"
                hlmTextarea
              ></textarea>
            </hlm-field>
          </div>
        </section>

        <section hlmCard>
          <div hlmCardHeader>
            <h3 hlmCardTitle>{{ t('tools.agent.InputFields') }}</h3>
          </div>
          <div hlmCardContent>
            <div hlmTableContainer>
              <table hlmTable>
                <thead hlmTHead>
                  <tr hlmTr>
                    <th hlmTh>{{ t('tools.agent.InputField') }}</th>
                    <th hlmTh>{{ t('tools.agent.InputType') }}</th>
                    <th hlmTh>{{ t('tools.agent.InputRequired') }}</th>
                  </tr>
                </thead>
                <tbody hlmTBody>
                  @for (field of inputFields(); track field.path) {
                    <tr
                      [attr.data-input-field]="field.path"
                      hlmTr
                    >
                      <td
                        class="font-mono"
                        hlmTd
                      >
                        {{ field.path }}
                      </td>
                      <td hlmTd>{{ t('tools.agent.InputType.' + field.type) }}</td>
                      <td hlmTd>
                        {{ field.required ? t('tools.agent.Yes') : t('tools.agent.No') }}
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section
          class="lg:col-span-3"
          hlmCard
        >
          <div hlmCardHeader>
            <h3 hlmCardTitle>{{ t('tools.agent.Descriptions') }}</h3>
          </div>
          <div
            class="space-y-4"
            hlmCardContent
          >
            @for (entry of signalForm.descriptions; track $index) {
              <hlm-field>
                <label
                  class="font-mono"
                  [for]="'agent-version-description-' + $index"
                  hlmFieldLabel
                >
                  {{ entry.path().value() }}
                </label>
                <textarea
                  [attr.data-description]="entry.path().value()"
                  [formField]="entry.text"
                  [id]="'agent-version-description-' + $index"
                  hlmTextarea
                ></textarea>
              </hlm-field>
            } @empty {
              <p class="text-muted-foreground text-sm">{{ t('tools.agent.NoDescriptions') }}</p>
            }
          </div>
        </section>
      </form>
    </div>
  `,
})
export class AgentVersionEditorComponent {
  // injections
  private readonly account = inject(CurrentAccountService);
  private readonly api = injectAgentManagerApi();
  private readonly errorText = injectAgentErrorText();
  private readonly transloco = inject(TranslocoService);

  // inputs
  readonly major = input.required<AgentMajor>();
  readonly version = input.required<AgentVersion>();

  // outputs
  readonly saved = output<void>();
  readonly back = output<void>();

  // state
  protected readonly statusColors: StatusColorMap = {
    DRAFT: 'amber',
    ACTIVE: 'green',
    RETIRED: 'gray',
  };
  protected readonly saving = signal(false);
  protected readonly failure = signal<string | null>(null);
  protected readonly inputFields = computed(() => inputFieldRows(this.major().inputDefinition));
  protected readonly editable = computed(
    () =>
      this.version().status === 'DRAFT' &&
      this.account.hasPermission('tools.agentVersion.editDraft'),
  );

  // form
  private readonly model = linkedSignal(() => contentOf(this.version()));
  protected readonly isDirty = computed(
    () => JSON.stringify(this.model()) !== JSON.stringify(contentOf(this.version())),
  );
  protected readonly signalForm = form(this.model, (path) => {
    readonly(path, () => !this.editable());
    required(path.provider);
    required(path.model);
    required(path.effort);
    required(path.maxTokens);
    required(path.systemPrompt);
    required(path.messageTemplate);
    applyEach(path.descriptions, (entry) => {
      readonly(entry.path);
    });
  });

  protected save(): void {
    submit(this.signalForm, async () => {
      const content = this.model();
      this.saving.set(true);
      this.failure.set(null);
      this.api
        .updateDraft({
          id: this.version().id,
          ...content,
          maxTokens: content.maxTokens!,
          descriptions: descriptionRecord(content.descriptions),
        })
        .pipe(finalize(() => this.saving.set(false)))
        .subscribe({
          next: () => {
            toast.success(this.transloco.translate('tools.agent.DraftSaved'));
            this.saved.emit();
          },
          error: (error: unknown) => this.failure.set(this.errorText(error)),
        });
    });
  }
}
