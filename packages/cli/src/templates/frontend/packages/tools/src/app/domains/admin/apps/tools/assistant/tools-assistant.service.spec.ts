import '@angular/compiler';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import {
  AssistedFormService,
  type AssistedFormPatchResult,
  type AssistedFormSnapshot,
} from '@aurora/modules/assisted-form';
import { CurrentAccountService } from '@aurora/modules/authentication';
import { GuidedActionRunner } from '@aurora/modules/guided-action';
import {
  ManualHelpService,
  manualSearchQuery,
  ManualService,
  TourRunnerService,
  type ManualIndexChapter,
} from '@aurora/modules/manual';
import { ScreenContextService, type ScreenContextSnapshot } from '@aurora/modules/screen-context';
import { TranslocoService } from '@jsverse/transloco';
import {
  ToolsAssistantConversationFeedbackEnum as Feedback,
  ToolsAssistantConversationFeedbackReasonEnum as Reason,
} from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { NEVER, of, Subject, throwError, type Observable } from 'rxjs';
import { vi } from 'vitest';
import {
  rateAssistantAnswerAssistantConversationMutation,
  reportAssistantActionAssistantConversationMutation,
} from '../assistant-conversation/data-access';
import {
  askAssistantAssistantUsageMutation,
  getAssistantStatusAssistantUsageQuery,
} from '../assistant-usage/data-access';
import { ToolsAssistantService, type ToolsGuidedAction } from './tools-assistant.service';

const ACTION: ToolsGuidedAction = {
  actionId: 'iam.account.open',
  label: 'Open accounts',
  route: '/iam/account',
  kind: 'open',
  tourId: 'iam.account.list',
  detailMode: null,
  prefill: [],
};

// The compile writes `detailMode` only on a `create` action.
const CREATE_ACTION: ToolsGuidedAction = {
  actionId: 'create-account',
  label: 'Create an account',
  route: '/iam/account',
  kind: 'create',
  tourId: 'general.form',
  detailMode: 'view',
  prefill: [],
};

const ANSWER = {
  turnId: 'turn-1',
  answer: 'Open the accounts screen.',
  coverage: 'ANSWERED',
  citations: [{ sectionId: 'iam.account.intro', chapterId: 'iam.account', title: 'Accounts' }],
  actions: [ACTION],
  formWrites: [] as { field: string; value: string }[],
  focusField: null as string | null,
};

/** The open form the chat sees: a labelled enum with translated options. */
const SNAPSHOT: AssistedFormSnapshot = {
  formId: 'tools.job',
  mode: 'new',
  fields: [
    {
      name: 'priority',
      label: 'Priority',
      kind: 'enum',
      options: [
        { value: 'NORMAL', label: 'Normal' },
        { value: 'EXPRESS', label: 'Express' },
      ],
      value: 'NORMAL',
      isMasked: false,
      isDisabled: false,
      isRequired: true,
      isEmpty: false,
      errors: [],
    },
    {
      name: 'isUrgent',
      label: 'Urgent',
      kind: 'boolean',
      options: [
        { value: 'true', label: 'Yes' },
        { value: 'false', label: 'No' },
      ],
      value: false,
      isMasked: false,
      isDisabled: false,
      isRequired: false,
      isEmpty: false,
      errors: [],
    },
  ],
};

/** The snapshot the registry reports once a patch wrote `values` (field name to typed value). */
const withValues = (values: Record<string, string | boolean>): AssistedFormSnapshot => ({
  ...SNAPSHOT,
  fields: SNAPSHOT.fields.map((field) =>
    field.name in values ? { ...field, value: values[field.name] } : field,
  ),
});

interface Options {
  /** What the registry reports: the snapshot of the open form, `null` when none is open. */
  snapshot?: AssistedFormSnapshot | null;
  /** What the registry reports after `patch()` ran: the values really written. Defaults to `snapshot`. */
  snapshotAfterPatch?: AssistedFormSnapshot | null;
  patchResult?: AssistedFormPatchResult | null;
  /** What the screen-context registry reports: the snapshot of the open screen, `null` when none. */
  screen?: ScreenContextSnapshot | null;
  /** Runs when the manual search is answered, to change the screen while the question is in flight. */
  onManualSearch?: () => void;
  /** Runs once the question is on its way and before its answer arrives (the form can change meanwhile). */
  beforeAnswer?: () => void;
  answer?: Partial<typeof ANSWER>;
  /** Current router url, query string and fragment included. */
  url?: string;
  permitted?: boolean;
  available?: boolean;
  pushToTalk?: boolean;
  handsFree?: boolean;
  accountId?: string | null;
  manualIndex?: Pick<ManualIndexChapter, 'id' | 'route' | 'tour'>[];
}

function setup(options: Options = {}) {
  const accountId = signal<string | null>(
    options.accountId === undefined ? 'a1' : options.accountId,
  );
  const permitted = signal(options.permitted ?? true);
  const isTourRunning = signal(false);
  const query = vi.fn((request: { query: unknown }): Observable<unknown> =>
    request.query === getAssistantStatusAssistantUsageQuery
      ? of({
          data: {
            toolsGetAssistantStatusAssistantUsage: {
              isAvailable: options.available ?? true,
              isPushToTalkEnabled: options.pushToTalk ?? false,
              isHandsFreeEnabled: options.handsFree ?? false,
            },
          },
        })
      : (options.onManualSearch?.(),
        of({ data: { manualSearch: [{ id: 'iam.account.intro' }, { id: 'iam.role.intro' }] } })),
  );
  const mutate = vi.fn(
    (request: {
      mutation: unknown;
      variables: { payload: Record<string, unknown> };
    }): Observable<unknown> => {
      if (request.mutation !== askAssistantAssistantUsageMutation) {
        return of({ data: { toolsRateAssistantAnswerAssistantConversation: true } });
      }
      options.beforeAnswer?.();
      return of({ data: { toolsAskAssistantAssistantUsage: { ...ANSWER, ...options.answer } } });
    },
  );
  const run = vi.fn(
    (_action: unknown, _options?: { withTour?: boolean; onTourCompleted?: () => void }) =>
      Promise.resolve(true),
  );
  const openHelp = vi.fn();
  const manualIndex = signal(options.manualIndex ?? []);
  let isPatched = false;
  const assistedForm = {
    registration: (options.snapshot ? { formId: options.snapshot.formId } : null) as {
      formId: string;
    } | null,
    currentRegistration() {
      return this.registration;
    },
    snapshot: vi.fn(() =>
      isPatched
        ? (options.snapshotAfterPatch ?? options.snapshot ?? null)
        : (options.snapshot ?? null),
    ),
    patch: vi.fn(() => {
      isPatched = true;
      return options.patchResult ?? null;
    }),
    focus: vi.fn(() => true),
    clearHighlight: vi.fn(),
  };

  const screenContext = { snapshot: vi.fn(() => options.screen ?? null) };

  TestBed.configureTestingModule({
    providers: [
      { provide: Apollo, useValue: { query, mutate } },
      {
        provide: CurrentAccountService,
        useValue: {
          accountId,
          hasPermission: (key: string) => permitted() && key === 'tools.assistant.ask',
        },
      },
      {
        provide: TranslocoService,
        useValue: {
          getActiveLang: () => 'en',
          translate: (key: string, params?: Record<string, string>) =>
            params ? `${key}|${Object.values(params).join('|')}` : key,
        },
      },
      { provide: AssistedFormService, useValue: assistedForm },
      { provide: ScreenContextService, useValue: screenContext },
      { provide: Router, useValue: { url: options.url ?? '/tools/key-value' } },
      { provide: ManualHelpService, useValue: { openHelp } },
      { provide: GuidedActionRunner, useValue: { run } },
      { provide: ManualService, useValue: { index: manualIndex } },
      { provide: TourRunnerService, useValue: { isTourRunning } },
    ],
  });
  return {
    service: TestBed.inject(ToolsAssistantService),
    accountId,
    permitted,
    isTourRunning,
    query,
    mutate,
    run,
    openHelp,
    manualIndex,
    assistedForm,
    screenContext,
  };
}

const mutationsOf = (mutate: ReturnType<typeof setup>['mutate'], mutation: unknown) =>
  mutate.mock.calls.filter(([request]) => request.mutation === mutation);

describe('ToolsAssistantService', () => {
  afterEach(() => TestBed.resetTestingModule());

  describe('availability', () => {
    it('is available only with the permission and the switch on', () => {
      const { service } = setup();
      expect(service.isAvailable()).toBe(false);

      service.loadStatus();

      expect(service.isAvailable()).toBe(true);
    });

    it('exposes the two listening modes the status reports', () => {
      const { service } = setup({ pushToTalk: true, handsFree: false });
      expect(service.isPushToTalkEnabled()).toBe(false);

      service.loadStatus();

      expect(service.isPushToTalkEnabled()).toBe(true);
      expect(service.isHandsFreeEnabled()).toBe(false);
    });

    it('reports no listening mode when the status fails', () => {
      const { service, query } = setup({ pushToTalk: true, handsFree: true });
      service.loadStatus();
      query.mockReturnValueOnce(throwError(() => new Error('down')));

      service.loadStatus();

      expect(service.isPushToTalkEnabled()).toBe(false);
      expect(service.isHandsFreeEnabled()).toBe(false);
    });

    it('is unavailable when the status says the switch is off', () => {
      const { service } = setup({ available: false });

      service.loadStatus();

      expect(service.isAvailable()).toBe(false);
    });

    it('is unavailable without the permission, and does not even ask for the status', () => {
      const { service, query } = setup({ permitted: false });

      service.loadStatus();

      expect(service.isAvailable()).toBe(false);
      expect(query).not.toHaveBeenCalled();
    });

    it('is unavailable when the permission is revoked even after the status said yes', () => {
      const { service, permitted } = setup();
      service.loadStatus();

      permitted.set(false);

      expect(service.isAvailable()).toBe(false);
    });

    it('is unavailable when the status request fails', () => {
      const { service, query } = setup();
      query.mockReturnValueOnce(throwError(() => new Error('forbidden')));

      service.loadStatus();

      expect(service.isAvailable()).toBe(false);
    });

    it('drops the conversation when the account changes', () => {
      const { service, accountId } = setup();
      service.loadStatus();
      service.ask('How do I create an account?');
      expect(service.messages()).toHaveLength(2);

      accountId.set('a2');
      service.loadStatus();

      expect(service.messages()).toEqual([]);
      expect(service.isOpen()).toBe(false);
    });
  });

  describe('new conversation', () => {
    const conversationIds = (mutate: ReturnType<typeof setup>['mutate']) =>
      mutationsOf(mutate, askAssistantAssistantUsageMutation).map(
        ([request]) => request.variables.payload['conversationId'],
      );

    it('empties the messages and sends the next question under another conversation id', () => {
      const { service, mutate } = setup();
      service.loadStatus();
      service.ask('How do I create an account?');
      expect(service.messages()).toHaveLength(2);

      service.newConversation();
      expect(service.messages()).toEqual([]);
      service.ask('And a role?');

      const [first, second] = conversationIds(mutate);
      expect(second).toEqual(expect.any(String));
      expect(second).not.toBe(first);
    });

    it('keeps the assistant on and the chat open, and does not ask the status again', () => {
      const { service, query } = setup();
      service.loadStatus();
      service.open();
      const statusCalls = () =>
        query.mock.calls.filter(
          ([request]) => request.query === getAssistantStatusAssistantUsageQuery,
        ).length;
      const before = statusCalls();

      service.newConversation();

      expect(service.isAvailable()).toBe(true);
      expect(service.isOpen()).toBe(true);
      expect(statusCalls()).toBe(before);
    });
  });

  describe('visibility', () => {
    it('hides while a tour runs and comes back with the same open state', () => {
      const { service, isTourRunning } = setup();
      service.loadStatus();
      service.open();
      expect(service.isVisible()).toBe(true);

      isTourRunning.set(true);
      expect(service.isVisible()).toBe(false);
      expect(service.isOpen()).toBe(true);

      isTourRunning.set(false);
      expect(service.isVisible()).toBe(true);
      expect(service.isOpen()).toBe(true);
    });

    it('comes back collapsed when it was collapsed before the tour', () => {
      const { service, isTourRunning } = setup();
      service.loadStatus();

      isTourRunning.set(true);
      isTourRunning.set(false);

      expect(service.isVisible()).toBe(true);
      expect(service.isOpen()).toBe(false);
    });

    it('toggle and collapse change only the open state', () => {
      const { service } = setup();
      service.toggle();
      expect(service.isOpen()).toBe(true);
      service.collapse();
      expect(service.isOpen()).toBe(false);
    });
  });

  describe('ask', () => {
    it('sends the path of the open screen as route, without query string or fragment', () => {
      const { service, query } = setup({ url: '/iam/role/edit/1?tab=permissions#top' });

      service.ask('How do I give a role permissions?');

      expect(query.mock.calls[0][0]).toMatchObject({
        variables: { route: '/iam/role/edit/1' },
      });
    });

    it('searches the manual and sends the found section ids with the language and conversation', () => {
      const { service, query, mutate } = setup();

      service.ask('  How do I create an account? ');

      expect(query.mock.calls[0][0]).toMatchObject({
        query: manualSearchQuery,
        variables: {
          lang: 'en',
          query: 'How do I create an account?',
          isFailureLogged: false,
          route: '/tools/key-value',
        },
      });
      const [request] = mutationsOf(mutate, askAssistantAssistantUsageMutation)[0];
      expect(request.variables.payload).toMatchObject({
        lang: 'en',
        question: 'How do I create an account?',
        sectionIds: ['iam.account.intro', 'iam.role.intro'],
      });
      expect(request.variables.payload['conversationId']).toEqual(expect.any(String));
    });

    it('keeps the same conversation id across questions', () => {
      const { service, mutate } = setup();

      service.ask('first');
      service.ask('second');

      const ids = mutationsOf(mutate, askAssistantAssistantUsageMutation).map(
        ([request]) => request.variables.payload['conversationId'],
      );
      expect(ids[0]).toBe(ids[1]);
    });

    it('stores the question and the answer with citations, actions and turn id', () => {
      const { service } = setup();

      service.ask('How do I create an account?');

      const [question, answer] = service.messages();
      expect(question).toMatchObject({ role: 'user', text: 'How do I create an account?' });
      expect(answer).toMatchObject({
        role: 'assistant',
        text: ANSWER.answer,
        turnId: 'turn-1',
        citations: ANSWER.citations,
        actions: [ACTION],
        rating: null,
      });
    });

    it('ignores a blank question and a question asked while another is pending', () => {
      const { service, query } = setup();
      query.mockReturnValue(NEVER);

      service.ask('   ');
      expect(service.messages()).toEqual([]);

      service.ask('first');
      service.ask('second');
      expect(service.messages()).toHaveLength(1);
    });

    it('shows the reading step as running while pending, and clears it when done', () => {
      const { service, query } = setup();
      const search = new Subject<unknown>();
      query.mockReturnValue(search);

      service.ask('How do I create an account?');
      expect(service.isPending()).toBe(true);
      expect(service.steps()).toEqual([
        { key: 'ReadingManual', status: 'running' },
        { key: 'WritingAnswer', status: 'pending' },
      ]);

      search.next({ data: { manualSearch: [{ id: 's1' }] } });
      search.complete();
      expect(service.isPending()).toBe(false);
      expect(service.steps()).toEqual([]);
    });

    it('moves to the writing step once the manual was read', () => {
      const { service, mutate } = setup();
      mutate.mockReturnValue(NEVER);

      service.ask('How do I create an account?');

      expect(service.steps()).toEqual([
        { key: 'ReadingManual', status: 'done' },
        { key: 'WritingAnswer', status: 'running' },
      ]);
    });

    it('stops pending when the provider fails, keeping the question', () => {
      const { service, mutate } = setup();
      mutate.mockReturnValue(throwError(() => new Error('quota')));

      service.ask('How do I create an account?');

      expect(service.isPending()).toBe(false);
      expect(service.steps()).toEqual([]);
      expect(service.messages().map((message) => message.role)).toEqual(['user']);
    });

    it('stops pending when the manual search fails and never asks the provider', () => {
      const { service, query, mutate } = setup();
      query.mockReturnValue(throwError(() => new Error('down')));

      service.ask('How do I create an account?');

      expect(service.isPending()).toBe(false);
      expect(mutate).not.toHaveBeenCalled();
    });
  });

  describe('on a screen that contributes context', () => {
    const SCREEN: ScreenContextSnapshot = {
      screenId: 'bpp.invoice',
      status: { label: 'In review' },
      facts: [{ label: 'Total', value: '10,00 EUR' }],
    };
    const askPayload = (mutate: ReturnType<typeof setup>['mutate']) =>
      mutationsOf(mutate, askAssistantAssistantUsageMutation)[0][0].variables.payload;

    it('sends the screen snapshot with the question', () => {
      const { service, mutate } = setup({ screen: SCREEN });

      service.ask('q');

      expect(askPayload(mutate)['screen']).toEqual(SCREEN);
    });

    it('takes the snapshot when the request leaves, after the manual search', () => {
      let state = 'In review';
      const { service, mutate, screenContext } = setup({
        onManualSearch: () => (state = 'Accepted'),
      });
      screenContext.snapshot.mockImplementation(() => ({
        screenId: 'bpp.invoice',
        status: { label: state },
      }));

      service.ask('q');

      expect(askPayload(mutate)['screen']).toEqual({
        screenId: 'bpp.invoice',
        status: { label: 'Accepted' },
      });
    });

    it('omits the screen key when nothing is contributed', () => {
      const { service, mutate } = setup({ screen: null });

      service.ask('q');

      expect(Object.keys(askPayload(mutate))).not.toContain('screen');
    });

    it('sends the path of the open screen as route with the question, also without a screen', () => {
      const { service, mutate } = setup({
        url: '/iam/role/edit/1?tab=permissions#top',
        screen: null,
      });

      service.ask('q');

      expect(askPayload(mutate)['route']).toBe('/iam/role/edit/1');
    });

    it('sends form and screen together', () => {
      const { service, mutate } = setup({ snapshot: SNAPSHOT, screen: SCREEN });

      service.ask('q');

      expect(askPayload(mutate)).toMatchObject({ form: SNAPSHOT, screen: SCREEN });
    });
  });

  describe('inside an open form', () => {
    const askPayload = (mutate: ReturnType<typeof setup>['mutate']) =>
      mutationsOf(mutate, askAssistantAssistantUsageMutation)[0][0].variables.payload;

    it('clears the highlight before sending the question', () => {
      const { service, assistedForm, mutate } = setup({ snapshot: SNAPSHOT });

      service.ask('q');

      expect(assistedForm.clearHighlight).toHaveBeenCalledTimes(1);
      expect(assistedForm.clearHighlight.mock.invocationCallOrder[0]).toBeLessThan(
        mutate.mock.invocationCallOrder[0],
      );
    });

    it('sends the snapshot of the open form with the question', () => {
      const { service, mutate } = setup({ snapshot: SNAPSHOT });

      service.ask('q');

      expect(askPayload(mutate)['form']).toEqual(SNAPSHOT);
    });

    it('omits the form entirely when no form is open', () => {
      const { service, mutate } = setup({ snapshot: null });

      service.ask('q');

      expect(Object.keys(askPayload(mutate))).not.toContain('form');
    });

    it('patches the writes of the answer, then announces each written field with its option label', () => {
      const { service, assistedForm } = setup({
        snapshot: SNAPSHOT,
        answer: {
          formWrites: [
            { field: 'priority', value: 'EXPRESS' },
            { field: 'isUrgent', value: 'true' },
          ],
        },
        patchResult: { written: ['priority', 'isUrgent'], dropped: [] },
        snapshotAfterPatch: withValues({ priority: 'EXPRESS', isUrgent: true }),
      });

      service.ask('make it express and urgent');

      expect(assistedForm.patch).toHaveBeenCalledExactlyOnceWith([
        { field: 'priority', value: 'EXPRESS' },
        { field: 'isUrgent', value: 'true' },
      ]);
      expect(service.messages()[1].announcements).toEqual([
        'tools.assistant.FieldWritten|Priority|Express',
        'tools.assistant.FieldWritten|Urgent|Yes',
      ]);
    });

    it('never announces a value the registry dropped', () => {
      const { service } = setup({
        snapshot: SNAPSHOT,
        answer: {
          formWrites: [
            { field: 'priority', value: 'URGENT' },
            { field: 'isUrgent', value: 'true' },
          ],
        },
        patchResult: { written: ['isUrgent'], dropped: ['priority'] },
        snapshotAfterPatch: withValues({ isUrgent: true }),
      });

      service.ask('make it urgent');

      expect(service.messages()[1].announcements).toEqual([
        'tools.assistant.FieldWritten|Urgent|Yes',
      ]);
    });

    it('announces the value the form holds when the model proposed another one for the same field', () => {
      const { service } = setup({
        snapshot: SNAPSHOT,
        answer: {
          formWrites: [
            { field: 'priority', value: 'EXPRESS' },
            { field: 'priority', value: 'urgent' },
          ],
        },
        patchResult: { written: ['priority'], dropped: ['priority'] },
        snapshotAfterPatch: withValues({ priority: 'EXPRESS' }),
      });

      service.ask('make it express');

      expect(service.messages()[1].announcements).toEqual([
        'tools.assistant.FieldWritten|Priority|Express',
      ]);
    });

    it('never patches nor announces when the answer only explains', () => {
      const { service, assistedForm } = setup({
        snapshot: SNAPSHOT,
        answer: { formWrites: [] },
        patchResult: { written: ['priority'], dropped: [] },
      });

      service.ask('what does priority mean?');

      expect(assistedForm.patch).not.toHaveBeenCalled();
      expect(service.messages()[1].announcements).toEqual([]);
    });

    it('announces nothing when the registry reports no open form any more', () => {
      const { service } = setup({
        snapshot: SNAPSHOT,
        answer: { formWrites: [{ field: 'priority', value: 'EXPRESS' }] },
        patchResult: null,
      });

      service.ask('make it express');

      expect(service.messages()[1].announcements).toEqual([]);
    });

    describe('when the form changed while the answer was on its way', () => {
      const answer = {
        formWrites: [{ field: 'priority', value: 'EXPRESS' }],
        focusField: 'isUrgent',
      };
      const patchResult = { written: ['priority'], dropped: [] };

      /** The form of the registry changes after the question left and before the answer arrives. */
      const setupWithFormChange = (change: { formId: string } | null) => {
        let context!: ReturnType<typeof setup>;
        context = setup({
          snapshot: SNAPSHOT,
          answer,
          patchResult,
          beforeAnswer: () => (context.assistedForm.registration = change),
        });
        return context;
      };

      it('writes, focuses and announces nothing when another form is open when the answer arrives', () => {
        const { service, assistedForm } = setupWithFormChange({ formId: 'tools.other' });

        service.ask('make it express');

        expect(assistedForm.patch).not.toHaveBeenCalled();
        expect(assistedForm.focus).not.toHaveBeenCalled();
        expect(service.messages()[1].announcements).toEqual([]);
        expect(service.messages()[1].text).toBe(ANSWER.answer);
      });

      it('treats another record of the same formId as another form', () => {
        const { service, assistedForm } = setupWithFormChange({ formId: SNAPSHOT.formId });

        service.ask('make it express');

        expect(assistedForm.patch).not.toHaveBeenCalled();
        expect(assistedForm.focus).not.toHaveBeenCalled();
      });

      it('writes nothing when the form was closed before the answer', () => {
        const { service, assistedForm } = setupWithFormChange(null);

        service.ask('make it express');

        expect(assistedForm.patch).not.toHaveBeenCalled();
        expect(assistedForm.focus).not.toHaveBeenCalled();
      });

      it('applies the answer when the same form is still open', () => {
        const { service, assistedForm } = setup({
          snapshot: SNAPSHOT,
          answer,
          patchResult,
          snapshotAfterPatch: withValues({ priority: 'EXPRESS' }),
        });

        service.ask('make it express');

        expect(assistedForm.patch).toHaveBeenCalledOnce();
        expect(assistedForm.focus).toHaveBeenCalledExactlyOnceWith('isUrgent');
        expect(service.messages()[1].announcements).toEqual([
          'tools.assistant.FieldWritten|Priority|Express',
        ]);
      });
    });

    it('focuses the field of the answer after writing', () => {
      const { service, assistedForm } = setup({
        snapshot: SNAPSHOT,
        answer: {
          formWrites: [{ field: 'priority', value: 'EXPRESS' }],
          focusField: 'isUrgent',
        },
        patchResult: { written: ['priority'], dropped: [] },
      });

      service.ask('q');

      expect(assistedForm.focus).toHaveBeenCalledExactlyOnceWith('isUrgent');
      expect(assistedForm.focus.mock.invocationCallOrder[0]).toBeGreaterThan(
        assistedForm.patch.mock.invocationCallOrder[0],
      );
    });

    it('does not focus anything when the answer names no field', () => {
      const { service, assistedForm } = setup({ snapshot: SNAPSHOT });

      service.ask('q');

      expect(assistedForm.focus).not.toHaveBeenCalled();
    });
  });

  describe('the voice turn', () => {
    const VOICE_ANSWER = { ...ANSWER, turnId: 'turn-voice' };

    describe('captureAskContext', () => {
      it('reads the language, the conversation, the route without query or fragment, the form and the screen', () => {
        const screen = { screenId: 'tools.job' } as ScreenContextSnapshot;
        const { service } = setup({
          url: '/tools/job/edit/1?tab=a#top',
          snapshot: SNAPSHOT,
          screen,
        });

        const context = service.captureAskContext();

        expect(context).toMatchObject({
          lang: 'en',
          route: '/tools/job/edit/1',
          form: SNAPSHOT,
          screen,
        });
        expect(context.conversationId).toMatch(/^[0-9a-f-]{36}$/);
        expect(context.sentFrom).toEqual({ formId: 'tools.job' });
      });

      it('reports no form, no screen and no registration when none is open', () => {
        const { service } = setup();

        expect(service.captureAskContext()).toMatchObject({
          form: null,
          screen: null,
          sentFrom: null,
        });
      });

      it('keeps the conversation id of the typed questions, and changes it with a new conversation', () => {
        const { service, mutate } = setup();

        const before = service.captureAskContext().conversationId;
        service.ask('typed');
        const typed = mutationsOf(mutate, askAssistantAssistantUsageMutation)[0][0].variables
          .payload['conversationId'];
        service.newConversation();

        expect(typed).toBe(before);
        expect(service.captureAskContext().conversationId).not.toBe(before);
      });

      it('is the one method ask takes the form, the screen and the registration from', () => {
        const { service, mutate } = setup({ snapshot: SNAPSHOT });
        const capture = vi.spyOn(service, 'captureAskContext');

        service.ask('typed question');

        expect(capture).toHaveBeenCalledOnce();
        expect(
          mutationsOf(mutate, askAssistantAssistantUsageMutation)[0][0].variables.payload,
        ).toMatchObject({
          form: SNAPSHOT,
          conversationId: capture.mock.results[0].value.conversationId,
        });
      });
    });

    describe('openVoiceQuestion', () => {
      it('adds the transcript as the user message, marks the chat pending and clears the highlight', () => {
        const { service, assistedForm } = setup();

        service.openVoiceQuestion('how do I create one?');

        expect(service.messages().map(({ role, text }) => [role, text])).toEqual([
          ['user', 'how do I create one?'],
        ]);
        expect(service.isPending()).toBe(true);
        expect(assistedForm.clearHighlight).toHaveBeenCalledOnce();
      });

      it('sends nothing to the server: the voice turn is asked over the socket', () => {
        const { service, query, mutate } = setup();

        service.openVoiceQuestion('how do I create one?');

        expect(query).not.toHaveBeenCalled();
        expect(mutate).not.toHaveBeenCalled();
      });

      it('drops a typed question while the voice turn is pending', () => {
        const { service, query, mutate } = setup();
        service.openVoiceQuestion('spoken');

        service.ask('typed meanwhile');

        expect(service.messages()).toHaveLength(1);
        expect(query).not.toHaveBeenCalled();
        expect(mutate).not.toHaveBeenCalled();
      });

      it('shows the writing step while the turn runs', () => {
        const { service } = setup();

        service.openVoiceQuestion('spoken');

        expect(service.steps()).toEqual([{ key: 'WritingAnswer', status: 'running' }]);
      });
    });

    describe('applyVoiceTurn', () => {
      it('adds the answer with its turn id, citations and actions, and ends the pending state', () => {
        const { service } = setup();
        service.openVoiceQuestion('q');

        service.applyVoiceTurn(VOICE_ANSWER as never, null);

        expect(service.isPending()).toBe(false);
        expect(service.steps()).toEqual([]);
        expect(service.messages()[1]).toMatchObject({
          role: 'assistant',
          text: ANSWER.answer,
          turnId: 'turn-voice',
          citations: ANSWER.citations,
          actions: ANSWER.actions,
        });
      });

      it('applies the writes and the focus against the form the phrase was sent from', () => {
        const { service, assistedForm } = setup({
          snapshot: SNAPSHOT,
          patchResult: { written: ['priority'], dropped: [] },
          snapshotAfterPatch: withValues({ priority: 'EXPRESS' }),
        });
        const { sentFrom } = service.captureAskContext();
        service.openVoiceQuestion('make it express');

        service.applyVoiceTurn(
          {
            ...VOICE_ANSWER,
            formWrites: [{ field: 'priority', value: 'EXPRESS' }],
            focusField: 'isUrgent',
          } as never,
          sentFrom,
        );

        expect(assistedForm.patch).toHaveBeenCalledExactlyOnceWith([
          { field: 'priority', value: 'EXPRESS' },
        ]);
        expect(assistedForm.focus).toHaveBeenCalledExactlyOnceWith('isUrgent');
        expect(service.messages()[1].announcements).toEqual([
          'tools.assistant.FieldWritten|Priority|Express',
        ]);
      });

      it.each([
        ['another form is open', { formId: 'tools.other' }],
        ['the form was closed', null],
      ])('shows only the text when %s by the time the turn arrives', (_label, change) => {
        const { service, assistedForm } = setup({
          snapshot: SNAPSHOT,
          patchResult: { written: ['priority'], dropped: [] },
        });
        const { sentFrom } = service.captureAskContext();
        service.openVoiceQuestion('make it express');
        assistedForm.registration = change;

        service.applyVoiceTurn(
          {
            ...VOICE_ANSWER,
            formWrites: [{ field: 'priority', value: 'EXPRESS' }],
            focusField: 'isUrgent',
          } as never,
          sentFrom,
        );

        expect(assistedForm.patch).not.toHaveBeenCalled();
        expect(assistedForm.focus).not.toHaveBeenCalled();
        expect(service.messages()[1].announcements).toEqual([]);
        expect(service.messages()[1].text).toBe(ANSWER.answer);
      });

      it('writes nothing for a phrase that was sent from no form', () => {
        const { service, assistedForm } = setup({ snapshot: SNAPSHOT });
        service.openVoiceQuestion('q');

        service.applyVoiceTurn(
          { ...VOICE_ANSWER, formWrites: [{ field: 'priority', value: 'EXPRESS' }] } as never,
          null,
        );

        expect(assistedForm.patch).not.toHaveBeenCalled();
      });
    });

    describe('failVoiceTurn', () => {
      it('ends the pending state and keeps the question', () => {
        const { service } = setup();
        service.openVoiceQuestion('q');

        service.failVoiceTurn();

        expect(service.isPending()).toBe(false);
        expect(service.steps()).toEqual([]);
        expect(service.messages().map(({ role }) => role)).toEqual(['user']);
      });

      it('lets a typed question go out again', () => {
        const { service, mutate } = setup();
        service.openVoiceQuestion('q');
        service.failVoiceTurn();

        service.ask('typed');

        expect(mutationsOf(mutate, askAssistantAssistantUsageMutation)).toHaveLength(1);
      });
    });
  });

  describe('rating', () => {
    it('sends USEFUL without a reason and records the rating', () => {
      const { service, mutate } = setup();
      service.ask('q');

      service.rateUseful('turn-1');

      expect(mutationsOf(mutate, rateAssistantAnswerAssistantConversationMutation)).toEqual([
        [
          {
            mutation: rateAssistantAnswerAssistantConversationMutation,
            variables: { payload: { id: 'turn-1', feedback: Feedback.USEFUL } },
          },
        ],
      ]);
      expect(service.messages()[1].rating).toEqual({ feedback: Feedback.USEFUL });
    });

    it('sends NOT_USEFUL with its reason', () => {
      const { service, mutate } = setup();
      service.ask('q');

      service.rateNotUseful('turn-1', Reason.INCORRECT);

      expect(
        mutationsOf(mutate, rateAssistantAnswerAssistantConversationMutation)[0][0],
      ).toMatchObject({
        variables: {
          payload: {
            id: 'turn-1',
            feedback: Feedback.NOT_USEFUL,
            feedbackReason: Reason.INCORRECT,
          },
        },
      });
      expect(service.messages()[1].rating).toEqual({
        feedback: Feedback.NOT_USEFUL,
        reason: Reason.INCORRECT,
      });
    });

    it('sends the rating of an answer only once', () => {
      const { service, mutate } = setup();
      service.ask('q');

      service.rateUseful('turn-1');
      service.rateUseful('turn-1');
      service.rateNotUseful('turn-1', Reason.UNCLEAR);

      expect(mutationsOf(mutate, rateAssistantAnswerAssistantConversationMutation)).toHaveLength(1);
    });

    it('does not send a second rating while the first is in flight', () => {
      const { service, mutate } = setup();
      service.ask('q');
      mutate.mockReturnValue(NEVER);

      service.rateUseful('turn-1');
      service.rateUseful('turn-1');

      expect(mutationsOf(mutate, rateAssistantAnswerAssistantConversationMutation)).toHaveLength(1);
    });

    it('leaves the answer unrated when the request fails, so the user can try again', () => {
      const { service, mutate } = setup();
      service.ask('q');
      mutate.mockReturnValueOnce(throwError(() => new Error('down')));

      service.rateUseful('turn-1');
      expect(service.messages()[1].rating).toBeNull();

      service.rateUseful('turn-1');
      expect(service.messages()[1].rating).toEqual({ feedback: Feedback.USEFUL });
    });

    it('ignores a rating for an unknown turn', () => {
      const { service, mutate } = setup();

      service.rateUseful('nope');

      expect(mutate).not.toHaveBeenCalled();
    });
  });

  describe('actions and citations', () => {
    it('runs the framework runner with the action mapped to its declaration and the tour choice', async () => {
      const { service, run } = setup();
      service.ask('q');

      await service.runAction('turn-1', CREATE_ACTION, true);
      await service.runAction('turn-1', CREATE_ACTION, false);

      const declared = {
        id: CREATE_ACTION.actionId,
        route: CREATE_ACTION.route,
        kind: CREATE_ACTION.kind,
        tourId: CREATE_ACTION.tourId,
        detailMode: CREATE_ACTION.detailMode,
      };
      expect(run.mock.calls.map(([action, options]) => [action, options?.withTour])).toEqual([
        [declared, true],
        [declared, false],
      ]);
    });

    it('passes the prefill of the action to the runner', async () => {
      const { service, run } = setup();
      service.ask('q');
      const prefill = [{ field: 'priority', value: 'EXPRESS' }];

      await service.runAction('turn-1', { ...ACTION, kind: 'create', prefill }, false);

      expect(run.mock.calls[0][1]).toMatchObject({ prefill });
    });

    it('reports the opened action on the turn only when the runner resolves true', async () => {
      const { service, run, mutate } = setup();
      service.ask('q');
      mutate.mockClear();

      run.mockResolvedValueOnce(false);
      await service.runAction('turn-1', ACTION, false);
      expect(mutationsOf(mutate, reportAssistantActionAssistantConversationMutation)).toEqual([]);

      await service.runAction('turn-1', ACTION, false);
      expect(mutationsOf(mutate, reportAssistantActionAssistantConversationMutation)).toEqual([
        [
          {
            mutation: reportAssistantActionAssistantConversationMutation,
            variables: { payload: { id: 'turn-1', openedActionId: ACTION.actionId } },
          },
        ],
      ]);
    });

    it('reports the completed tour through onTourCompleted, and only then', async () => {
      const { service, run, mutate } = setup();
      service.ask('q');
      await service.runAction('turn-1', ACTION, true);
      const reportedByRunAction = mutationsOf(
        mutate,
        reportAssistantActionAssistantConversationMutation,
      ).map(([request]) => request.variables.payload);
      expect(reportedByRunAction.some((payload) => payload['isTourCompleted'])).toBe(false);
      mutate.mockClear();

      run.mock.calls[0][1]?.onTourCompleted?.();

      expect(mutationsOf(mutate, reportAssistantActionAssistantConversationMutation)).toEqual([
        [
          {
            mutation: reportAssistantActionAssistantConversationMutation,
            variables: {
              payload: { id: 'turn-1', openedActionId: ACTION.actionId, isTourCompleted: true },
            },
          },
        ],
      ]);
    });

    it('sends no mutation other than the two reports when running an action', async () => {
      const { service, run, mutate } = setup();
      service.ask('q');
      mutate.mockClear();

      await service.runAction('turn-1', ACTION, true);
      run.mock.calls[0][1]?.onTourCompleted?.();

      expect(mutate).toHaveBeenCalledTimes(2);
      for (const [request] of mutate.mock.calls) {
        expect(request.mutation).toBe(reportAssistantActionAssistantConversationMutation);
      }
    });

    it('shows the preparing step while the runner works, then clears it', async () => {
      const { service, run } = setup();
      let finish: () => void = () => undefined;
      run.mockReturnValue(new Promise<boolean>((resolve) => (finish = () => resolve(true))));

      const done = service.runAction('turn-1', ACTION, true);
      expect(service.steps()).toEqual([
        { key: 'PreparingAction', status: 'running' },
        { key: 'StartingTour', status: 'pending' },
      ]);

      finish();
      await done;
      expect(service.steps()).toEqual([]);
    });

    it('omits the tour step for an action with no tour', async () => {
      const { service, run } = setup();
      run.mockReturnValue(new Promise<boolean>(() => undefined));

      void service.runAction('turn-1', { ...ACTION, tourId: null }, true);

      expect(service.steps().map((step) => step.key)).toEqual(['PreparingAction']);
    });

    it('omits the tour step when the user chose no guide, even if the action has a tour', async () => {
      const { service, run } = setup();
      run.mockReturnValue(new Promise<boolean>(() => undefined));

      void service.runAction('turn-1', ACTION, false);

      expect(service.steps().map((step) => step.key)).toEqual(['PreparingAction']);
    });

    it('opens the help sheet on the chapter and the section of a citation', () => {
      const { service, openHelp } = setup();

      service.openCitation(ANSWER.citations[0]);

      expect(openHelp).toHaveBeenCalledExactlyOnceWith('iam.account', 'iam.account.intro');
    });

    describe('citation tour', () => {
      const citation = ANSWER.citations[0];
      const tour = { id: 'iam.account', title: 'Accounts', steps: [] };
      const chapter = { id: 'iam.account', route: '/iam/account', tour };

      it('has a tour when the chapter of the citation declares a route and a tour', () => {
        const { service } = setup({ manualIndex: [chapter] });

        expect(service.hasCitationTour(citation)).toBe(true);
      });

      it('has no tour when the chapter declares a tour but no route', () => {
        const { service } = setup({ manualIndex: [{ ...chapter, route: null }] });

        expect(service.hasCitationTour(citation)).toBe(false);
      });

      it('has no tour when the chapter declares no tour', () => {
        const { service } = setup({ manualIndex: [{ ...chapter, tour: null }] });

        expect(service.hasCitationTour(citation)).toBe(false);
      });

      it('has no tour when no chapter of the index has the id of the citation', () => {
        const { service } = setup({ manualIndex: [{ ...chapter, id: 'iam.role' }] });

        expect(service.hasCitationTour(citation)).toBe(false);
      });

      it('follows the index once it loads', () => {
        const { service, manualIndex } = setup();
        expect(service.hasCitationTour(citation)).toBe(false);

        manualIndex.set([chapter]);

        expect(service.hasCitationTour(citation)).toBe(true);
      });

      it('opens the screen and starts the tour from the first step, reporting nothing', async () => {
        const { service, run, mutate } = setup({ manualIndex: [chapter] });

        await service.startCitationTour(citation);

        expect(run).toHaveBeenCalledExactlyOnceWith(
          { id: 'iam.account', route: '/iam/account', kind: 'open', tourId: 'iam.account' },
          { withTour: true },
        );
        expect(mutate).not.toHaveBeenCalled();
      });

      it('does nothing for a citation without a tour', async () => {
        const { service, run } = setup({ manualIndex: [{ ...chapter, tour: null }] });

        await service.startCitationTour(citation);

        expect(run).not.toHaveBeenCalled();
      });
    });
  });
});
