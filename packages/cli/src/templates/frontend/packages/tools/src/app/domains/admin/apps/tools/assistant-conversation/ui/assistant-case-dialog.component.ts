import { Component, computed, inject, linkedSignal, model, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { form, FormField } from '@angular/forms/signals';
import { isIntroSection, manualChapterQuery, manualIndexQuery } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideX } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmNativeSelectImports } from '@spartan-ng/helm/native-select';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import {
  ToolsAssistantConversationCoverageEnum,
  type ToolsAssistantConversation,
} from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { finalize, map } from 'rxjs';
import { injectAgentErrorText } from '../../agent/data-access/agent-manager.format';
import { createAssistantCaseMutation } from '../data-access/assistant-case.graphql';

/** Turns a turn of a conversation into a test case of the assistant agent. */
@Component({
  selector: 'au-assistant-case-dialog',
  imports: [
    FormField,
    TranslocoDirective,
    NgIcon,
    HlmAlertImports,
    HlmButtonImports,
    HlmDialogImports,
    HlmFieldImports,
    HlmInputImports,
    HlmNativeSelectImports,
    HlmSpinnerImports,
    HlmTextareaImports,
  ],
  providers: [provideTranslocoScope('tools'), provideIcons({ lucideX })],
  template: `
    <ng-container *transloco="let t; scope: 'tools'">
      <hlm-dialog
        [state]="turn() ? 'open' : 'closed'"
        (closed)="turn.set(null)"
      >
        <hlm-dialog-content
          *hlmDialogPortal="let ctx"
          class="max-h-[85vh] overflow-y-auto sm:max-w-xl"
        >
          <hlm-dialog-header>
            <h3 hlmDialogTitle>{{ t('tools.assistant-conversation.TestCaseTitle') }}</h3>
            <p hlmDialogDescription>{{ t('tools.assistant-conversation.TestCaseMessage') }}</p>
          </hlm-dialog-header>

          @if (failure(); as message) {
            <div
              hlmAlert
              variant="destructive"
            >
              <p hlmAlertDescription>{{ message }}</p>
            </div>
          }

          <form
            id="assistant-case-form"
            class="space-y-4"
            novalidate
            (submit)="$event.preventDefault(); create()"
          >
            <hlm-field>
              <label
                for="assistant-case-name"
                hlmFieldLabel
              >
                {{ t('tools.assistant-conversation.CaseName') }}
              </label>
              <input
                id="assistant-case-name"
                aria-required="true"
                [formField]="signalForm.name"
                hlmInput
              />
            </hlm-field>
            <hlm-field>
              <label
                for="assistant-case-question"
                hlmFieldLabel
              >
                {{ t('tools.assistant-conversation.Question') }}
              </label>
              <textarea
                id="assistant-case-question"
                aria-describedby="assistant-case-question-hint"
                aria-required="true"
                [formField]="signalForm.question"
                hlmTextarea
              ></textarea>
              <p
                id="assistant-case-question-hint"
                hlmFieldDescription
              >
                {{ t('tools.assistant-conversation.PersonalDataHint') }}
              </p>
            </hlm-field>
            <hlm-field>
              <label
                for="assistant-case-route"
                hlmFieldLabel
              >
                {{ t('tools.assistant-conversation.Route') }}
              </label>
              <input
                id="assistant-case-route"
                aria-describedby="assistant-case-route-hint"
                aria-required="true"
                [formField]="signalForm.route"
                hlmInput
              />
              <p
                id="assistant-case-route-hint"
                hlmFieldDescription
              >
                {{ t('tools.assistant-conversation.RouteHint') }}
              </p>
            </hlm-field>
            <hlm-field>
              <label
                for="assistant-case-coverage"
                hlmFieldLabel
              >
                {{ t('tools.assistant-conversation.ExpectedCoverage') }}
              </label>
              <hlm-native-select
                [value]="coverage()"
                selectId="assistant-case-coverage"
                (valueChange)="coverage.set($event ?? '')"
              >
                <option
                  hlmNativeSelectOption
                  value=""
                ></option>
                @for (option of coverages; track option) {
                  <option
                    [value]="option"
                    hlmNativeSelectOption
                  >
                    {{ t('tools.assistant-conversation.Coverage.' + option) }}
                  </option>
                }
              </hlm-native-select>
            </hlm-field>
          </form>

          <fieldset class="space-y-2">
            <legend class="text-sm font-medium">
              {{ t('tools.assistant-conversation.ExpectedSections') }}
            </legend>
            <ul
              data-testid="sections"
              class="space-y-1"
            >
              @for (id of sectionIds(); track id) {
                <li class="flex items-center justify-between gap-2 rounded-md border px-2 py-1">
                  <span class="font-mono text-sm break-all">{{ id }}</span>
                  <button
                    type="button"
                    [attr.aria-label]="t('tools.assistant-conversation.RemoveSection', { id })"
                    hlmBtn
                    size="icon-sm"
                    variant="ghost"
                    (click)="removeSection(id)"
                  >
                    <ng-icon name="lucideX" />
                  </button>
                </li>
              }
            </ul>
            @if (sectionIds().length === 0) {
              <p class="text-muted-foreground text-sm">
                {{ t('tools.assistant-conversation.NoExpectedSections') }}
              </p>
            }
            <div class="flex flex-col gap-2 sm:flex-row sm:items-end">
              <hlm-field class="flex-1">
                <label
                  for="assistant-case-chapter"
                  hlmFieldLabel
                >
                  {{ t('tools.assistant-conversation.Chapter') }}
                </label>
                <hlm-native-select
                  [value]="chapterId()"
                  selectId="assistant-case-chapter"
                  (valueChange)="chapterId.set($event ?? '')"
                >
                  <option
                    hlmNativeSelectOption
                    value=""
                  ></option>
                  @for (chapter of chapterList(); track chapter.id) {
                    <option
                      [value]="chapter.id"
                      hlmNativeSelectOption
                    >
                      {{ chapter.title }}
                    </option>
                  }
                </hlm-native-select>
              </hlm-field>
              <hlm-field class="flex-1">
                <label
                  for="assistant-case-section"
                  hlmFieldLabel
                >
                  {{ t('tools.assistant-conversation.Section') }}
                </label>
                <hlm-native-select
                  [value]="sectionId()"
                  selectId="assistant-case-section"
                  (valueChange)="sectionId.set($event ?? '')"
                >
                  <option
                    hlmNativeSelectOption
                    value=""
                  ></option>
                  @for (section of sectionOptions(); track section.id) {
                    <option
                      [value]="section.id"
                      hlmNativeSelectOption
                    >
                      {{
                        section.isIntro
                          ? t('tools.assistant-conversation.Introduction')
                          : section.title
                      }}
                    </option>
                  }
                </hlm-native-select>
              </hlm-field>
              <button
                type="button"
                [disabled]="!sectionId()"
                hlmBtn
                variant="outline"
                (click)="addSection()"
              >
                {{ t('tools.assistant-conversation.AddSection') }}
              </button>
            </div>
          </fieldset>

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
              type="submit"
              [disabled]="saving() || !isComplete()"
              form="assistant-case-form"
              hlmBtn
            >
              @if (saving()) {
                <hlm-spinner />
              }
              {{ t('tools.assistant-conversation.CreateTestCase') }}
            </button>
          </hlm-dialog-footer>
        </hlm-dialog-content>
      </hlm-dialog>
    </ng-container>
  `,
})
export class AssistantCaseDialogComponent {
  // injections
  private readonly apollo = inject(Apollo);
  private readonly transloco = inject(TranslocoService);
  private readonly errorText = injectAgentErrorText();

  // inputs
  readonly turn = model<ToolsAssistantConversation | null>(null);

  // state: each turn starts clean
  protected readonly coverages = Object.values(ToolsAssistantConversationCoverageEnum);
  protected readonly saving = signal(false);
  protected readonly failure = linkedSignal<ToolsAssistantConversation | null, string | null>({
    source: this.turn,
    computation: () => null,
  });
  // Not prefilled: what the answer should have covered is the person's judgement.
  protected readonly coverage = linkedSignal<ToolsAssistantConversation | null, string>({
    source: this.turn,
    computation: () => '',
  });
  protected readonly sectionIds = linkedSignal<ToolsAssistantConversation | null, string[]>({
    source: this.turn,
    computation: (turn) => [...((turn?.citedSectionIds ?? []) as string[])],
  });
  protected readonly chapterId = linkedSignal<ToolsAssistantConversation | null, string>({
    source: this.turn,
    computation: () => '',
  });
  protected readonly sectionId = linkedSignal<string, string>({
    source: this.chapterId,
    computation: () => '',
  });

  // the manual, in the language the turn was asked in
  private readonly chapters = rxResource({
    params: () => this.turn()?.lang,
    stream: ({ params: lang }) =>
      this.apollo
        .query({ query: manualIndexQuery, variables: { lang } })
        .pipe(map((result) => result.data?.manualIndex ?? [])),
  });
  private readonly chapter = rxResource({
    params: () => {
      const lang = this.turn()?.lang;

      return lang && this.chapterId() ? { lang, id: this.chapterId() } : undefined;
    },
    stream: ({ params }) =>
      this.apollo
        .query({ query: manualChapterQuery, variables: params })
        .pipe(map((result) => result.data?.manualChapter ?? null)),
  });
  protected readonly chapterList = computed(() =>
    this.chapters.hasValue() ? this.chapters.value() : [],
  );
  protected readonly sectionOptions = computed(() => {
    const chapter = this.chapter.hasValue() ? this.chapter.value() : null;

    return (chapter?.sections ?? []).map((section) => ({
      id: section.id,
      title: section.title,
      isIntro: isIntroSection(chapter!, section),
    }));
  });

  // form
  private readonly model = linkedSignal<
    ToolsAssistantConversation | null,
    { name: string; question: string; route: string }
  >({
    source: this.turn,
    computation: (turn) => ({ name: '', question: turn?.question ?? '', route: '' }),
  });
  protected readonly signalForm = form(this.model);
  protected readonly isComplete = computed(
    () => Object.values(this.model()).every((value) => value.trim()) && !!this.coverage(),
  );

  protected addSection(): void {
    const id = this.sectionId();
    this.sectionIds.update((ids) => (ids.includes(id) ? ids : [...ids, id]));
    this.sectionId.set('');
  }

  protected removeSection(id: string): void {
    this.sectionIds.update((ids) => ids.filter((sectionId) => sectionId !== id));
  }

  protected create(): void {
    if (!this.isComplete()) return;

    const { name, question, route } = this.model();
    this.saving.set(true);
    this.failure.set(null);
    this.apollo
      .mutate({
        mutation: createAssistantCaseMutation,
        variables: {
          payload: {
            turnId: this.turn()!.id,
            name: name.trim(),
            question: question.trim(),
            route: route.trim(),
            coverage: this.coverage() as ToolsAssistantConversationCoverageEnum,
            citedSectionIds: this.sectionIds(),
          },
        },
      })
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          toast.success(this.transloco.translate('tools.assistant-conversation.TestCaseCreated'));
          this.turn.set(null);
        },
        error: (error: unknown) => this.failure.set(this.errorText(error)),
      });
  }
}
