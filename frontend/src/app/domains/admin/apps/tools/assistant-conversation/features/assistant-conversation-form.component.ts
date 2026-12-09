/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-conversation.module.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import { type ToolsAssistantConversation } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-assistant-conversation-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmTextareaImports,
    HlmSwitchImports,
    HlmSelectImports,
  ],
  providers: [provideTranslocoScope('tools')],
  template: `
    <ng-container *transloco="let t; scope: 'tools'">
      <form
        id="assistant-conversation-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('tools.assistant-conversation.AccountUsername') }}
          </label>
          <input
            id="accountUsername"
            [formField]="signalForm.accountUsername"
            hlmInput
          />
          @for (error of signalForm.accountUsername().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('tools.assistant-conversation.Lang') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="lang"
            aria-required="true"
            [formField]="signalForm.lang"
            hlmInput
          />
          @for (error of signalForm.lang().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('tools.assistant-conversation.Question') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <textarea
            id="question"
            aria-required="true"
            [formField]="signalForm.question"
            hlmTextarea
          ></textarea>
          @for (error of signalForm.question().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('tools.assistant-conversation.Answer') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <textarea
            id="answer"
            aria-required="true"
            [formField]="signalForm.answer"
            hlmTextarea
          ></textarea>
          @for (error of signalForm.answer().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmFieldLabel>
            {{ t('tools.assistant-conversation.Coverage') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select [formField]="signalForm.coverage">
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="coverage"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('tools.assistant-conversation.Coverage.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="ANSWERED">
                {{ t('tools.assistant-conversation.Coverage.ANSWERED') }}
              </hlm-select-item>
              <hlm-select-item value="PARTIAL">
                {{ t('tools.assistant-conversation.Coverage.PARTIAL') }}
              </hlm-select-item>
              <hlm-select-item value="NOT_FOUND">
                {{ t('tools.assistant-conversation.Coverage.NOT_FOUND') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.coverage().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('tools.assistant-conversation.InputTokens') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="inputTokens"
            aria-required="true"
            type="number"
            [formField]="signalForm.inputTokens"
            step="1"
            hlmInput
          />
          @for (error of signalForm.inputTokens().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('tools.assistant-conversation.OutputTokens') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="outputTokens"
            aria-required="true"
            type="number"
            [formField]="signalForm.outputTokens"
            step="1"
            hlmInput
          />
          @for (error of signalForm.outputTokens().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('tools.assistant-conversation.Model') }}
          </label>
          <input
            id="model"
            [formField]="signalForm.model"
            hlmInput
          />
          @for (error of signalForm.model().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmFieldLabel>
            {{ t('tools.assistant-conversation.ModelHosting') }}
          </label>
          <hlm-select [formField]="signalForm.modelHosting">
            <hlm-select-trigger
              class="w-full"
              buttonId="modelHosting"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('tools.assistant-conversation.ModelHosting.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="HOSTED">
                {{ t('tools.assistant-conversation.ModelHosting.HOSTED') }}
              </hlm-select-item>
              <hlm-select-item value="SELF_HOSTED">
                {{ t('tools.assistant-conversation.ModelHosting.SELF_HOSTED') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.modelHosting().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('tools.assistant-conversation.EstimatedCost') }}
          </label>
          <input
            id="estimatedCost"
            type="number"
            [formField]="signalForm.estimatedCost"
            step="0.00000001"
            hlmInput
          />
          @for (error of signalForm.estimatedCost().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('tools.assistant-conversation.OpenedActionId') }}
          </label>
          <input
            id="openedActionId"
            [formField]="signalForm.openedActionId"
            hlmInput
          />
          @for (error of signalForm.openedActionId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 pt-9 md:col-span-3">
          <!-- No 'for' on the label: hlm-switch registers the BrnLabelable that BrnLabel
               reads for [attr.for], and the label also wraps the switch so BrnSwitch finds
               it via closest(label). A static 'for' would WIN over that binding and could
               then disagree with the id the switch really renders. -->
          <!-- has-data-checked:bg-transparent cancels the tint that HlmFieldLabel paints
               when a checkable control inside it is on. Spartan means that as a card
               affordance; a switch row does not want it. Neutralized here instead of in
               the vendored directive, so a Spartan update cannot silently bring it back. -->
          <label
            class="flex items-center has-data-checked:bg-transparent dark:has-data-checked:bg-transparent"
            hlmFieldLabel
          >
            <hlm-switch
              class="mr-2"
              [formField]="signalForm.isTourCompleted"
              inputId="isTourCompleted"
            />
            {{ t('tools.assistant-conversation.IsTourCompleted') }}
          </label>
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmFieldLabel>
            {{ t('tools.assistant-conversation.Feedback') }}
          </label>
          <hlm-select [formField]="signalForm.feedback">
            <hlm-select-trigger
              class="w-full"
              buttonId="feedback"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('tools.assistant-conversation.Feedback.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="USEFUL">
                {{ t('tools.assistant-conversation.Feedback.USEFUL') }}
              </hlm-select-item>
              <hlm-select-item value="NOT_USEFUL">
                {{ t('tools.assistant-conversation.Feedback.NOT_USEFUL') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.feedback().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('tools.assistant-conversation.FeedbackReason') }}
          </label>
          <hlm-select [formField]="signalForm.feedbackReason">
            <hlm-select-trigger
              class="w-full"
              buttonId="feedbackReason"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('tools.assistant-conversation.FeedbackReason.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="MISSING_INFO">
                {{ t('tools.assistant-conversation.FeedbackReason.MISSING_INFO') }}
              </hlm-select-item>
              <hlm-select-item value="INCORRECT">
                {{ t('tools.assistant-conversation.FeedbackReason.INCORRECT') }}
              </hlm-select-item>
              <hlm-select-item value="UNCLEAR">
                {{ t('tools.assistant-conversation.FeedbackReason.UNCLEAR') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.feedbackReason().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class AssistantConversationFormComponent {
  // inputs
  readonly initial = input<ToolsAssistantConversation | null>(null);
  readonly mode = input.required<'new' | 'edit'>();
  // createOnly (add-create-only-property-semantics): distinct from `mode`,
  // which stays the ROUTE/presentation mode — it drives the verb and title
  // upstream (view-frame.eta, the detail shell's breadcrumb) and is
  // untouched by this input. `transportMode`, when bound, is the mode this
  // save actually travels as. The two diverge on an embedded-i18n
  // aggregate's "create the first translation of an EXISTING row" route
  // (`new/:id/:langId`): the route mode is 'new', but the row already
  // exists, so the save goes out as an update. Optional and always
  // declared (like `mode`) — falls back to `mode()` wherever the caller has
  // nothing different to report, which is every non-i18n or table-strategy
  // caller.
  readonly transportMode = input<'new' | 'edit'>();

  // outputs
  readonly save = output<ToolsAssistantConversation>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    accountId: string | null;
    accountUsername: string;
    conversationId: string | null;
    lang: string;
    question: string;
    answer: string;
    coverage: string | null;
    sentSectionIds: string[];
    citedSectionIds: string[];
    inputTokens: number | null;
    outputTokens: number | null;
    model: string;
    modelHosting: string | null;
    estimatedCost: number | null;
    offeredActionIds: string[];
    openedActionId: string;
    isTourCompleted: boolean;
    feedback: string | null;
    feedbackReason: string | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      accountId: init?.accountId ?? null,
      accountUsername: init?.accountUsername ?? '',
      conversationId: init?.conversationId ?? null,
      lang: init?.lang ?? '',
      question: init?.question ?? '',
      answer: init?.answer ?? '',
      coverage: init?.coverage ?? null,
      sentSectionIds: init?.sentSectionIds ?? [],
      citedSectionIds: init?.citedSectionIds ?? [],
      inputTokens: init?.inputTokens ?? 0,
      outputTokens: init?.outputTokens ?? 0,
      model: init?.model ?? '',
      modelHosting: init?.modelHosting ?? null,
      estimatedCost: init?.estimatedCost ?? null,
      offeredActionIds: init?.offeredActionIds ?? [],
      openedActionId: init?.openedActionId ?? '',
      isTourCompleted: init?.isTourCompleted ?? false,
      feedback: init?.feedback ?? null,
      feedbackReason: init?.feedbackReason ?? null,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    maxLength(path.accountUsername, 128);
    required(path.lang);
    maxLength(path.lang, 10);
    required(path.question);
    required(path.answer);
    required(path.coverage);
    required(path.sentSectionIds);
    required(path.citedSectionIds);
    required(path.inputTokens);
    required(path.outputTokens);
    maxLength(path.model, 255);
    required(path.offeredActionIds);
    maxLength(path.openedActionId, 255);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as ToolsAssistantConversation);
    });
  }
}
