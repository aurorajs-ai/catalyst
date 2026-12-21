import { computed, inject, Service, signal, type Signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  AssistedFormService,
  type AssistedFormRegistrationToken,
  type AssistedFormSnapshot,
} from '@aurora/modules/assisted-form';
import { CurrentAccountService } from '@aurora/modules/authentication';
import { GuidedActionRunner, type GuidedAction } from '@aurora/modules/guided-action';
import {
  ManualHelpService,
  manualSearchQuery,
  ManualService,
  TourRunnerService,
} from '@aurora/modules/manual';
import { ScreenContextService, type ScreenContextSnapshot } from '@aurora/modules/screen-context';
import { TranslocoService } from '@jsverse/transloco';
import {
  ToolsAssistantConversationFeedbackEnum,
  ToolsAssistantConversationFeedbackReasonEnum,
  type ToolsAssistantAction,
  type ToolsAssistantAnswer,
  type ToolsAssistantCitation,
} from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { finalize, map, switchMap, tap } from 'rxjs';
import {
  rateAssistantAnswerAssistantConversationMutation,
  reportAssistantActionAssistantConversationMutation,
} from '../assistant-conversation/data-access';
import {
  askAssistantAssistantUsageMutation,
  getAssistantStatusAssistantUsageQuery,
} from '../assistant-usage/data-access';

/** An action the backend already validated against the screen declarations (D8). */
export type ToolsGuidedAction = Pick<
  ToolsAssistantAction,
  'actionId' | 'label' | 'route' | 'kind' | 'tourId' | 'detailMode' | 'prefill'
>;

/** Permission that grants the assistant (backend `@Auth('tools.assistant.ask')`). */
const ASK_PERMISSION = 'tools.assistant.ask';

export type ToolsAssistantRating =
  | { feedback: ToolsAssistantConversationFeedbackEnum.USEFUL }
  | {
      feedback: ToolsAssistantConversationFeedbackEnum.NOT_USEFUL;
      reason: ToolsAssistantConversationFeedbackReasonEnum;
    };

/**
 * What a question carries besides its text, taken at one moment. `sentFrom` is the form the
 * question was sent from: its answer may only act on that same registration.
 */
export interface ToolsAssistantAskContext {
  lang: string;
  conversationId: string;
  /** Path of the screen on display, without query string or fragment. */
  route: string;
  form: AssistedFormSnapshot | null;
  screen: ScreenContextSnapshot | null;
  sentFrom: AssistedFormRegistrationToken | null;
}

export interface ToolsAssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  /** Turn the backend stored for this answer; the key of its rating and action reports. */
  turnId: string | null;
  citations: ToolsAssistantCitation[];
  actions: ToolsGuidedAction[];
  /** One line per field the assistant wrote into the open form, built from what was really written. */
  announcements: string[];
  rating: ToolsAssistantRating | null;
  /** A rating is on its way: the controls must not send a second one. */
  isRating: boolean;
}

/** Client-side phases of one request, not server events (design D7). */
export type ToolsAssistantStepKey =
  'ReadingManual' | 'WritingAnswer' | 'PreparingAction' | 'StartingTour';

export interface ToolsAssistantStep {
  key: ToolsAssistantStepKey;
  status: 'pending' | 'running' | 'done';
}

/**
 * State of the floating assistant chat. Root-level so the conversation, its open state and its
 * steps survive every route change; a page reload starts empty (nothing is persisted). The
 * component only renders it. Backend errors (quota, question too long, provider) reach the user
 * through the global GraphQL error link, so a failed request here only stops the pending state.
 */
@Service()
export class ToolsAssistantService {
  private readonly apollo = inject(Apollo);
  private readonly account = inject(CurrentAccountService);
  private readonly transloco = inject(TranslocoService);
  private readonly router = inject(Router);
  private readonly manualHelp = inject(ManualHelpService);
  private readonly tours = inject(TourRunnerService);
  private readonly runner = inject(GuidedActionRunner);
  private readonly manual = inject(ManualService);
  private readonly assistedForm = inject(AssistedFormService);
  private readonly screenContext = inject(ScreenContextService);

  private readonly _isStatusOn = signal(false);
  private readonly _isPushToTalkEnabled = signal(false);
  private readonly _isHandsFreeEnabled = signal(false);
  private readonly _isOpen = signal(false);
  private readonly _isPending = signal(false);
  private readonly _messages = signal<ToolsAssistantMessage[]>([]);
  private readonly _steps = signal<ToolsAssistantStep[]>([]);
  private conversationId = crypto.randomUUID();
  private statusAccountId: string | null = null;
  private nextMessageId = 0;

  /** The account holds `tools.assistant.ask`; reactive, so the chat can load the status once it does. */
  readonly isPermitted: Signal<boolean> = computed(() =>
    this.account.hasPermission(ASK_PERMISSION),
  );

  /** The account holds the permission AND the backend says the assistant switch is on. */
  readonly isAvailable: Signal<boolean> = computed(() => this._isStatusOn() && this.isPermitted());

  /** Listening modes the administrator enabled; they decide the voice controls of the chat. */
  readonly isPushToTalkEnabled: Signal<boolean> = this._isPushToTalkEnabled.asReadonly();
  readonly isHandsFreeEnabled: Signal<boolean> = this._isHandsFreeEnabled.asReadonly();

  /** The chat is on screen: available and no guided tour is running (D7, option A). */
  readonly isVisible: Signal<boolean> = computed(
    () => this.isAvailable() && !this.tours.isTourRunning(),
  );

  /** Expanded (conversation shown) or collapsed to the launcher. Untouched by a tour. */
  readonly isOpen: Signal<boolean> = this._isOpen.asReadonly();
  readonly isPending: Signal<boolean> = this._isPending.asReadonly();
  readonly messages: Signal<ToolsAssistantMessage[]> = this._messages.asReadonly();
  readonly steps: Signal<ToolsAssistantStep[]> = this._steps.asReadonly();

  /**
   * The action that opens the screen of each chapter that declares a route and a tour, by chapter
   * id. Derived from the manual index, never from the model: a citation offers a tour only when
   * its screen declares one.
   *
   * @rule BR-TOOLS-ASSISTANT-USAGE-013 — the tour of a citation comes from the declarations, not
   *   from the model, and is not a guided action of `actions.yaml`.
   */
  private readonly citationTourActions: Signal<ReadonlyMap<string, GuidedAction>> = computed(
    () =>
      new Map(
        this.manual
          .index()
          .flatMap(({ id, route, tour }) =>
            route && tour ? [[id, { id, route, kind: 'open', tourId: tour.id }] as const] : [],
          ),
      ),
  );

  /**
   * Reads the switch for the current account. Without the permission the query is forbidden, so
   * it is not sent and the chat stays unavailable. Another account than the last one starts from an
   * empty conversation: nothing of the previous principal may outlive the switch.
   */
  loadStatus(): void {
    const accountId = this.account.accountId();
    if (accountId !== this.statusAccountId) {
      this.statusAccountId = accountId;
      this.reset();
    }
    if (!this.isPermitted()) return;

    this.apollo
      .query({ query: getAssistantStatusAssistantUsageQuery, fetchPolicy: 'network-only' })
      .subscribe({
        next: (result) =>
          this.setStatus(
            result.error ? undefined : result.data?.toolsGetAssistantStatusAssistantUsage,
          ),
        error: () => this.setStatus(undefined),
      });
  }

  private setStatus(
    status:
      | { isAvailable: boolean; isPushToTalkEnabled: boolean; isHandsFreeEnabled: boolean }
      | undefined,
  ): void {
    this._isStatusOn.set(status?.isAvailable ?? false);
    this._isPushToTalkEnabled.set(status?.isPushToTalkEnabled ?? false);
    this._isHandsFreeEnabled.set(status?.isHandsFreeEnabled ?? false);
  }

  open(): void {
    this._isOpen.set(true);
  }

  collapse(): void {
    this._isOpen.set(false);
  }

  toggle(): void {
    this._isOpen.update((isOpen) => !isOpen);
  }

  /**
   * Asks the assistant. The manual search engine picks the candidate sections (D5: the chat sends
   * their ids, the backend reads them with the principal's permissions), then the provider answers.
   * `isFailureLogged: false`: the question is private, so a search with no result must not log it.
   * `route` is the path of the screen on display (no query string, no fragment): its sections rank
   * first, so «how do I create one?» finds the screen the user is looking at, and the question
   * carries it so the model knows which screen is open.
   */
  ask(rawQuestion: string): void {
    const question = rawQuestion.trim();
    if (!question || this._isPending()) return;

    this.assistedForm.clearHighlight();
    this._messages.update((messages) => [...messages, this.newMessage('user', question)]);
    this._isPending.set(true);
    // The form the question was sent from: its answer may only act on that same registration.
    let sentFrom: AssistedFormRegistrationToken | null = null;
    this._steps.set([
      { key: 'ReadingManual', status: 'running' },
      { key: 'WritingAnswer', status: 'pending' },
    ]);

    this.apollo
      .query({
        query: manualSearchQuery,
        variables: {
          lang: this.transloco.getActiveLang(),
          query: question,
          isFailureLogged: false,
          route: this.currentRoute(),
        },
        fetchPolicy: 'network-only',
      })
      .pipe(
        map((result) => {
          if (result.error) throw result.error;
          return (result.data?.manualSearch ?? []).map((section) => section.id);
        }),
        tap(() =>
          this._steps.set([
            { key: 'ReadingManual', status: 'done' },
            { key: 'WritingAnswer', status: 'running' },
          ]),
        ),
        switchMap((sectionIds) => {
          // Taken when the question is sent, not when it was typed: the manual search is async.
          const context = this.captureAskContext();
          sentFrom = context.sentFrom;
          return this.apollo.mutate({
            mutation: askAssistantAssistantUsageMutation,
            variables: {
              payload: {
                lang: context.lang,
                conversationId: context.conversationId,
                question,
                sectionIds,
                route: context.route,
                ...(context.form ? { form: context.form } : {}),
                ...(context.screen ? { screen: context.screen } : {}),
              },
            },
          });
        }),
        finalize(() => {
          this._isPending.set(false);
          this._steps.set([]);
        }),
      )
      .subscribe({
        next: (result) => {
          const answer = result.data?.toolsAskAssistantAssistantUsage;
          if (answer) this.pushAnswer(answer, sentFrom);
        },
        error: () => undefined,
      });
  }

  /**
   * The context of a question, read at this moment: the typed `ask` takes it when its request
   * leaves (the manual search is async) and the voice channel when the phrase is sent, so both
   * report the same form, screen and registration.
   *
   * @rule BR-TOOLS-ASSISTANT-USAGE-005 — the form snapshot is taken here, sent and never stored.
   * @rule BR-TOOLS-ASSISTANT-USAGE-006 — the screen context is taken here, sent and never stored.
   */
  captureAskContext(): ToolsAssistantAskContext {
    return {
      lang: this.transloco.getActiveLang(),
      conversationId: this.conversationId,
      route: this.currentRoute(),
      form: this.assistedForm.snapshot(),
      screen: this.screenContext.snapshot(),
      sentFrom: this.assistedForm.currentRegistration(),
    };
  }

  /**
   * A question asked by voice: the transcript is shown as the user message and the chat is pending
   * until `applyVoiceTurn` or `failVoiceTurn`. Nothing is sent: the server asks over the socket.
   */
  openVoiceQuestion(question: string): void {
    this.assistedForm.clearHighlight();
    this._messages.update((messages) => [...messages, this.newMessage('user', question)]);
    this._isPending.set(true);
    this._steps.set([{ key: 'WritingAnswer', status: 'running' }]);
  }

  /** The stored voice turn: shown and applied exactly as the answer to a typed question. */
  applyVoiceTurn(turn: ToolsAssistantAnswer, sentFrom: AssistedFormRegistrationToken | null): void {
    this.settleVoiceTurn();
    this.pushAnswer(turn, sentFrom);
  }

  /** The voice turn ended without an answer: the question stays and the chat is free again. */
  failVoiceTurn(): void {
    this.settleVoiceTurn();
  }

  private settleVoiceTurn(): void {
    this._isPending.set(false);
    this._steps.set([]);
  }

  private currentRoute(): string {
    return this.router.url.split(/[?#]/)[0];
  }

  /** Starts an empty conversation: the next question goes out with no previous turns. */
  newConversation(): void {
    this._messages.set([]);
    this.conversationId = crypto.randomUUID();
  }

  rateUseful(turnId: string): void {
    this.rate(turnId, { feedback: ToolsAssistantConversationFeedbackEnum.USEFUL });
  }

  /** The reason is part of the signature: «not useful» never goes out without one. */
  rateNotUseful(turnId: string, reason: ToolsAssistantConversationFeedbackReasonEnum): void {
    this.rate(turnId, {
      feedback: ToolsAssistantConversationFeedbackEnum.NOT_USEFUL,
      reason,
    });
  }

  /**
   * Runs a validated action of the answer of `turnId`, showing its phases while it works, and
   * reports the turn: the opened action once the screen was reached, the tour once the user
   * finishes it. `withTour` is the user's choice: the guide control asks for the tour, the main
   * one does not. The reports are the reporting channel (D14), not a business write.
   *
   * @rule BR-TOOLS-ASSISTANT-USAGE-004 — it navigates, hands the action's prefill to the runner and
   *   reports; the only mutations it sends are the two turn reports, never a save of the screen it
   *   opens (case 11).
   */
  async runAction(turnId: string, action: ToolsGuidedAction, withTour: boolean): Promise<void> {
    this._steps.set([
      { key: 'PreparingAction', status: 'running' },
      ...(withTour && action.tourId ? [{ key: 'StartingTour', status: 'pending' } as const] : []),
    ]);
    try {
      const arrived = await this.runner.run(
        {
          id: action.actionId,
          route: action.route,
          kind: action.kind,
          tourId: action.tourId,
          detailMode: action.detailMode,
        },
        {
          withTour,
          prefill: action.prefill,
          onTourCompleted: () =>
            this.reportAction({
              id: turnId,
              openedActionId: action.actionId,
              isTourCompleted: true,
            }),
        },
      );
      if (arrived) this.reportAction({ id: turnId, openedActionId: action.actionId });
    } finally {
      this._steps.set([]);
    }
  }

  /** A citation opens the help sheet on its chapter and section; the chat keeps its state meanwhile. */
  openCitation(citation: Pick<ToolsAssistantCitation, 'chapterId' | 'sectionId'>): void {
    this.manualHelp.openHelp(citation.chapterId, citation.sectionId);
  }

  /** The screen the citation documents declares a guided tour. Reactive: reads the manual index. */
  hasCitationTour(citation: Pick<ToolsAssistantCitation, 'chapterId'>): boolean {
    return this.citationTourActions().has(citation.chapterId);
  }

  /**
   * Opens the screen of the citation and starts its tour from the first step. Reports nothing.
   *
   * @rule BR-TOOLS-ASSISTANT-USAGE-013 — navigation and the declared tour only; no form, no report.
   */
  async startCitationTour(citation: Pick<ToolsAssistantCitation, 'chapterId'>): Promise<void> {
    const action = this.citationTourActions().get(citation.chapterId);
    if (action) await this.runner.run(action, { withTour: true });
  }

  private reportAction(payload: {
    id: string;
    openedActionId: string;
    isTourCompleted?: boolean;
  }): void {
    // Fire and forget: the global error link reports a failure; this is only telemetry.
    this.apollo
      .mutate({
        mutation: reportAssistantActionAssistantConversationMutation,
        variables: { payload },
      })
      .subscribe({ error: () => undefined });
  }

  private rate(turnId: string, rating: ToolsAssistantRating): void {
    const message = this._messages().find((candidate) => candidate.turnId === turnId);
    if (!message || message.rating !== null || message.isRating) return;

    this.patchTurn(turnId, { isRating: true });
    this.apollo
      .mutate({
        mutation: rateAssistantAnswerAssistantConversationMutation,
        variables: {
          payload:
            rating.feedback === ToolsAssistantConversationFeedbackEnum.USEFUL
              ? { id: turnId, feedback: rating.feedback }
              : { id: turnId, feedback: rating.feedback, feedbackReason: rating.reason },
        },
      })
      .pipe(finalize(() => this.patchTurn(turnId, { isRating: false })))
      .subscribe({
        next: (result) => {
          if (!result.error) this.patchTurn(turnId, { rating });
        },
        error: () => undefined,
      });
  }

  /**
   * The writes of the answer go through the registry's validated patch; the announcement is built
   * from what it really wrote, never from the model's text, so a dropped value is never announced.
   * When the form the question was sent from is no longer the open one (the user moved to another
   * form, or another record of the same one), the answer is shown as text only: nothing is written,
   * focused or announced.
   *
   * @rule BR-TOOLS-ASSISTANT-USAGE-005 — writes only through `patch()`, announces only what it
   *   reports as written, and never saves.
   */
  private pushAnswer(
    answer: ToolsAssistantAnswer,
    sentFrom: AssistedFormRegistrationToken | null,
  ): void {
    const isSameForm = sentFrom !== null && this.assistedForm.currentRegistration() === sentFrom;
    const result =
      isSameForm && answer.formWrites.length > 0
        ? this.assistedForm.patch(answer.formWrites)
        : null;
    const announcements = result ? this.announceWrites(result.written) : [];
    this._messages.update((messages) => [
      ...messages,
      {
        ...this.newMessage('assistant', answer.answer),
        turnId: answer.turnId,
        citations: answer.citations,
        actions: answer.actions,
        announcements,
      },
    ]);
    if (isSameForm && answer.focusField) this.assistedForm.focus(answer.focusField);
  }

  /**
   * «Priority: Express»: the field label and the option label, read from the registry after the
   * patch. The form holds what `patch()` really wrote, so the model's list of writes (which may
   * repeat a field with different values) is never the source.
   */
  private announceWrites(written: readonly string[]): string[] {
    const form = this.assistedForm.snapshot();
    return written.map((name) => {
      const field = form?.fields.find((candidate) => candidate.name === name);
      const value = String(field?.value ?? '');
      const option = field?.options.find((candidate) => candidate.value === value);
      return this.transloco.translate('tools.assistant.FieldWritten', {
        field: field?.label ?? name,
        value: option?.label ?? value,
      });
    });
  }

  private patchTurn(turnId: string, patch: Partial<ToolsAssistantMessage>): void {
    this._messages.update((messages) =>
      messages.map((message) => (message.turnId === turnId ? { ...message, ...patch } : message)),
    );
  }

  private newMessage(role: ToolsAssistantMessage['role'], text: string): ToolsAssistantMessage {
    return {
      id: `message-${++this.nextMessageId}`,
      role,
      text,
      turnId: null,
      citations: [],
      actions: [],
      announcements: [],
      rating: null,
      isRating: false,
    };
  }

  private reset(): void {
    this.setStatus(undefined);
    this._isOpen.set(false);
    this._isPending.set(false);
    this._steps.set([]);
    this.newConversation();
  }
}
