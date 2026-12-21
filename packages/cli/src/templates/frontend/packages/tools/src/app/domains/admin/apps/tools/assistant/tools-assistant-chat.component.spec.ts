import { Dialog } from '@angular/cdk/dialog';
import '@angular/compiler';
import { Component, signal } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { AssistedFormService } from '@aurora/modules/assisted-form';
import { CurrentAccountService } from '@aurora/modules/authentication';
import { GuidedActionRunner } from '@aurora/modules/guided-action';
import { ManualHelpService, ManualService, TourRunnerService } from '@aurora/modules/manual';
import { provideTransloco, TranslocoService, type TranslocoLoader } from '@jsverse/transloco';
import { Apollo } from 'apollo-angular';
import { NEVER, of, type Observable } from 'rxjs';
import { vi } from 'vitest';
import { rateAssistantAnswerAssistantConversationMutation } from '../assistant-conversation/data-access';
import {
  askAssistantAssistantUsageMutation,
  getAssistantStatusAssistantUsageQuery,
} from '../assistant-usage/data-access';
import { ToolsAssistantChat } from './tools-assistant-chat.component';
import { VOICE_LEVEL_DOT, type VoiceLevels } from './tools-assistant-voice-level';
import {
  ToolsAssistantVoiceService,
  type ToolsAssistantVoiceMode,
  type ToolsAssistantVoiceState,
} from './tools-assistant-voice.service';
import { ToolsAssistantService, type ToolsGuidedAction } from './tools-assistant.service';

@Component({ selector: 'au-test-dialog', template: '<p>dialog</p>' })
class TestDialog {}

class EmptyLoader implements TranslocoLoader {
  getTranslation() {
    return of({});
  }
}

const ACTION: ToolsGuidedAction = {
  actionId: 'iam.account.open',
  label: 'Open accounts',
  route: '/iam/account',
  kind: 'open',
  tourId: null,
  prefill: [],
};

const ANSWER = {
  turnId: 'turn-1',
  answer: 'Open the accounts screen.',
  coverage: 'ANSWERED',
  citations: [{ sectionId: 'iam.account.intro', chapterId: 'iam.account', title: 'Accounts' }],
  actions: [ACTION],
  formWrites: [] as { field: string; value: string }[],
  focusField: null,
};

function setup(
  options: {
    permitted?: boolean;
    available?: boolean;
    pushToTalk?: boolean;
    handsFree?: boolean;
    actions?: ToolsGuidedAction[];
    /** Writes the model proposed, and what the registry reports it really wrote. */
    formWrites?: { field: string; value: string }[];
    written?: string[];
    reducedMotion?: boolean;
    /** Chapters of the manual index; a chapter with route and tour makes its citation guidable. */
    guidedChapterIds?: string[];
  } = {},
) {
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
      : of({ data: { manualSearch: [{ id: 'iam.account.intro' }] } }),
  );
  const mutate = vi.fn((request: { mutation: unknown }): Observable<unknown> =>
    request.mutation === askAssistantAssistantUsageMutation
      ? of({
          data: {
            toolsAskAssistantAssistantUsage: {
              ...ANSWER,
              actions: options.actions ?? ANSWER.actions,
              formWrites: options.formWrites ?? [],
            },
          },
        })
      : of({ data: { toolsRateAssistantAnswerAssistantConversation: true } }),
  );
  const run = vi.fn(
    (_action: unknown, _options?: { withTour?: boolean; onTourCompleted?: () => void }) =>
      Promise.resolve(true),
  );
  const openHelp = vi.fn();
  const manualIndex = signal(
    (options.guidedChapterIds ?? []).map((id) => ({
      id,
      route: `/${id}`,
      tour: { id, title: id, steps: [] },
    })),
  );
  const helpOpen = signal(false);
  const written = options.written ?? [];
  const openForm = options.formWrites ? { formId: 'tools.job' } : null;
  const assistedForm = {
    currentRegistration: vi.fn(() => openForm),
    snapshot: vi.fn(() =>
      options.formWrites
        ? {
            formId: 'tools.job',
            mode: 'new' as const,
            fields: options.formWrites.map(({ field }) => ({
              name: field,
              label: field,
              kind: 'enum' as const,
              options: [],
              isMasked: false,
              isDisabled: false,
              isRequired: false,
              isEmpty: false,
              errors: [],
            })),
          }
        : null,
    ),
    patch: vi.fn(() => ({ written, dropped: [] })),
    focus: vi.fn(),
    clearHighlight: vi.fn(),
  };

  const voice = {
    state: signal<ToolsAssistantVoiceState>('idle'),
    mode: signal<ToolsAssistantVoiceMode>('hands-free'),
    isRecording: signal(false),
    errorKey: signal<string | null>(null),
    isActive: signal(false),
    levels: signal<VoiceLevels>([VOICE_LEVEL_DOT, VOICE_LEVEL_DOT, VOICE_LEVEL_DOT]),
    // Like the real service, opening a session is visible at once.
    start: vi.fn((mode: ToolsAssistantVoiceMode) => {
      voice.mode.set(mode);
      voice.state.set('connecting');
      voice.isActive.set(true);
      return Promise.resolve();
    }),
    stop: vi.fn(),
    destroy: vi.fn(),
    startRecording: vi.fn(),
    stopRecording: vi.fn(),
  };

  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({ matches: options.reducedMotion ?? false, media: query })),
  );
  TestBed.configureTestingModule({
    providers: [
      { provide: ToolsAssistantVoiceService, useValue: voice },
      { provide: Apollo, useValue: { query, mutate } },
      {
        provide: CurrentAccountService,
        useValue: {
          accountId: signal('a1'),
          hasPermission: (key: string) => permitted() && key === 'tools.assistant.ask',
          permissionsLoaded: signal(true),
        },
      },
      { provide: ManualHelpService, useValue: { openHelp, isOpen: helpOpen } },
      { provide: GuidedActionRunner, useValue: { run } },
      { provide: ManualService, useValue: { index: manualIndex } },
      { provide: AssistedFormService, useValue: assistedForm },
      { provide: TourRunnerService, useValue: { isTourRunning } },
      provideTransloco({
        config: { availableLangs: ['en'], defaultLang: 'en', prodMode: true },
        loader: EmptyLoader,
      }),
    ],
  });
  TestBed.inject(TranslocoService).setActiveLang('en');
  return { permitted, isTourRunning, query, mutate, run, openHelp, helpOpen, assistedForm, voice };
}

async function mount(): Promise<ComponentFixture<ToolsAssistantChat>> {
  const fixture = TestBed.createComponent(ToolsAssistantChat);
  await fixture.whenStable();
  return fixture;
}

const $ = <T extends HTMLElement>(testId: string): T | null =>
  document.querySelector<T>(`[data-testid="${testId}"]`);
const $$ = (testId: string): HTMLElement[] =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-testid="${testId}"]`));

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  await new Promise((resolve) => setTimeout(resolve));
  fixture.detectChanges();
}

describe('ToolsAssistantChat', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
    document.body.replaceChildren();
  });

  it('shows the launcher when the account may ask and the switch is on', async () => {
    setup();
    const fixture = await mount();
    TestBed.inject(ToolsAssistantService).loadStatus();
    await settle(fixture);

    expect($('assistant-launcher')).not.toBeNull();
  });

  it('shows neither launcher nor chat without the permission', async () => {
    setup({ permitted: false });
    const fixture = await mount();
    TestBed.inject(ToolsAssistantService).loadStatus();
    TestBed.inject(ToolsAssistantService).open();
    await settle(fixture);

    expect($('assistant-launcher')).toBeNull();
    expect($('assistant-chat')).toBeNull();
  });

  it('shows neither launcher nor chat when the switch is off', async () => {
    setup({ available: false });
    const fixture = await mount();
    TestBed.inject(ToolsAssistantService).loadStatus();
    await settle(fixture);

    expect($('assistant-launcher')).toBeNull();
  });

  it('asks the status by itself once the permission is there', async () => {
    const { query } = setup();
    const fixture = await mount();
    await settle(fixture);

    expect(
      query.mock.calls.some(([request]) => request.query === getAssistantStatusAssistantUsageQuery),
    ).toBe(true);
    expect($('assistant-launcher')).not.toBeNull();
  });

  describe('with the assistant on', () => {
    async function open(options: Parameters<typeof setup>[0] = {}): Promise<
      {
        fixture: ComponentFixture<ToolsAssistantChat>;
        service: ToolsAssistantService;
      } & ReturnType<typeof setup>
    > {
      const mocks = setup(options);
      const fixture = await mount();
      const service = TestBed.inject(ToolsAssistantService);
      service.loadStatus();
      await settle(fixture);
      $('assistant-launcher')?.click();
      await settle(fixture);
      return { fixture, service, ...mocks };
    }

    it('opens from the launcher with an empty state and example questions', async () => {
      await open();

      expect($('assistant-chat')).not.toBeNull();
      expect($('assistant-empty')).not.toBeNull();
      expect($$('assistant-example').length).toBeGreaterThan(0);
    });

    it('asks the example question that the user chooses', async () => {
      const { fixture, mutate } = await open();

      $$('assistant-example')[0].click();
      await settle(fixture);

      expect(
        mutate.mock.calls.some(
          ([request]) => request.mutation === askAssistantAssistantUsageMutation,
        ),
      ).toBe(true);
      expect($('assistant-empty')).toBeNull();
      expect($$('assistant-message').length).toBe(2);
    });

    it('sends the typed question with Enter', async () => {
      const { fixture, service } = await open();
      const input = $<HTMLTextAreaElement>('assistant-input')!;

      input.value = 'How do I create an account?';
      input.dispatchEvent(new Event('input'));
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      await settle(fixture);

      expect(service.messages()[0].text).toBe('How do I create an account?');
    });

    it('renders no backdrop and lets a click on the page through without closing the chat', async () => {
      const { fixture, service } = await open();
      const pageButton = document.createElement('button');
      const clicked = vi.fn();
      pageButton.addEventListener('click', clicked);
      document.body.append(pageButton);

      expect(document.querySelector('.cdk-overlay-backdrop')).toBeNull();
      pageButton.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
      pageButton.click();
      await settle(fixture);

      expect(clicked).toHaveBeenCalledTimes(1);
      expect(service.isOpen()).toBe(true);
      expect($('assistant-chat')).not.toBeNull();
    });

    it('collapses with Escape and with the minimize button, keeping the conversation', async () => {
      const { fixture, service } = await open();
      service.ask('q');
      await settle(fixture);

      document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await settle(fixture);
      expect(service.isOpen()).toBe(false);
      expect($('assistant-chat')).toBeNull();

      $('assistant-launcher')?.click();
      await settle(fixture);
      expect($$('assistant-message').length).toBe(2);

      $('assistant-minimize')?.click();
      await settle(fixture);
      expect(service.isOpen()).toBe(false);
    });

    it('releases the voice service when the chat is destroyed, even with no session open', async () => {
      const { fixture, voice } = await open();
      expect(voice.isActive()).toBe(false);

      fixture.destroy();

      expect(voice.destroy).toHaveBeenCalledOnce();
    });

    it('survives destroying and recreating the component', async () => {
      const { fixture, service } = await open();
      service.ask('q');
      await settle(fixture);

      fixture.destroy();
      expect($('assistant-chat')).toBeNull();
      const next = await mount();
      await settle(next);

      expect($('assistant-chat')).not.toBeNull();
      expect($$('assistant-message').length).toBe(2);
    });

    it('hides the launcher and the chat while a tour runs and restores them after', async () => {
      const { fixture, isTourRunning } = await open();

      isTourRunning.set(true);
      await settle(fixture);
      expect($('assistant-launcher')).toBeNull();
      expect($('assistant-chat')).toBeNull();

      isTourRunning.set(false);
      await settle(fixture);
      expect($('assistant-launcher')).not.toBeNull();
      expect($('assistant-chat')).not.toBeNull();
    });

    it('takes the focus when opened from the launcher but not when restored after a tour', async () => {
      const { fixture, isTourRunning } = await open();
      expect($('assistant-chat')?.contains(document.activeElement)).toBe(true);

      isTourRunning.set(true);
      await settle(fixture);
      $('assistant-launcher')?.focus();
      isTourRunning.set(false);
      await settle(fixture);

      expect($('assistant-chat')).not.toBeNull();
      expect($('assistant-chat')?.contains(document.activeElement)).toBe(false);
    });

    it('shows the steps of a pending request', async () => {
      const { fixture, mutate } = await open();
      mutate.mockReturnValue(NEVER);

      TestBed.inject(ToolsAssistantService).ask('q');
      await settle(fixture);

      expect($$('assistant-step').map((step) => step.getAttribute('data-step-status'))).toEqual([
        'done',
        'running',
      ]);
    });

    it('lists the citations and opens the help sheet on the cited chapter', async () => {
      const { fixture, service, openHelp } = await open();
      service.ask('q');
      await settle(fixture);

      $$('assistant-citation')[0].click();

      expect(openHelp).toHaveBeenCalledExactlyOnceWith('iam.account', 'iam.account.intro');
    });

    it('offers a tour control beside a citation whose screen declares a tour', async () => {
      const { fixture, service, run } = await open({ guidedChapterIds: ['iam.account'] });
      service.ask('q');
      await settle(fixture);

      const control = $$('assistant-citation-tour')[0];
      expect(control.getAttribute('aria-label')).toBe('tools.assistant.CitationTour: Accounts');

      control.click();

      expect(run).toHaveBeenCalledExactlyOnceWith(
        { id: 'iam.account', route: '/iam.account', kind: 'open', tourId: 'iam.account' },
        { withTour: true },
      );
    });

    it('disables the tour control of a citation while an action is running', async () => {
      const { fixture, service, run } = await open({ guidedChapterIds: ['iam.account'] });
      service.ask('q');
      await settle(fixture);
      expect($<HTMLButtonElement>('assistant-citation-tour')?.disabled).toBe(false);

      run.mockReturnValue(new Promise(() => undefined));
      void service.runAction('turn-1', ACTION, false);
      await settle(fixture);

      expect($<HTMLButtonElement>('assistant-citation-tour')?.disabled).toBe(true);
    });

    it('shows only the link for a citation whose screen declares no tour', async () => {
      const { fixture, service } = await open({ guidedChapterIds: ['iam.role'] });
      service.ask('q');
      await settle(fixture);

      expect($$('assistant-citation')).toHaveLength(1);
      expect($$('assistant-citation-tour')).toHaveLength(0);
    });

    it('labels the citations as the manual, apart from the actions', async () => {
      const { fixture, service } = await open();
      service.ask('q');
      await settle(fixture);

      const citations = $('assistant-citations');
      expect(citations?.textContent).toContain('tools.assistant.CitationsLabel');
      expect(citations?.contains($$('assistant-citation')[0])).toBe(true);
      expect(citations?.contains($$('assistant-action')[0])).toBe(false);
    });

    it('the main control of an action takes the user to the screen without a guide', async () => {
      const { fixture, service, run } = await open();
      service.ask('q');
      await settle(fixture);

      $$('assistant-action')[0].click();

      expect(run).toHaveBeenCalledTimes(1);
      expect(run.mock.calls[0][0]).toMatchObject({ id: ACTION.actionId, route: ACTION.route });
      expect(run.mock.calls[0][1]?.withTour).toBe(false);
    });

    it('offers no guide control for an action that declares no tour', async () => {
      const { fixture, service } = await open();
      service.ask('q');
      await settle(fixture);

      expect($$('assistant-action')).toHaveLength(1);
      expect($$('assistant-action-guide')).toHaveLength(0);
    });

    it('the guide control of an action with a tour takes the user to the screen with the tour', async () => {
      const guided = { ...ACTION, tourId: 'iam.account.list' };
      const { fixture, service, run } = await open({ actions: [guided] });
      service.ask('q');
      await settle(fixture);

      $$('assistant-action-guide')[0].click();

      expect(run).toHaveBeenCalledTimes(1);
      expect(run.mock.calls[0][0]).toMatchObject({
        id: guided.actionId,
        tourId: 'iam.account.list',
      });
      expect(run.mock.calls[0][1]?.withTour).toBe(true);
    });

    it('marks every action control with a decorative icon that citations lack', async () => {
      const guided = { ...ACTION, tourId: 'iam.account.list' };
      const { fixture, service } = await open({ actions: [guided] });
      service.ask('q');
      await settle(fixture);

      for (const control of [$$('assistant-action')[0], $$('assistant-action-guide')[0]]) {
        expect(control.querySelector('ng-icon')?.getAttribute('aria-hidden')).toBe('true');
      }
      expect($$('assistant-citation')[0].querySelector('ng-icon')).toBeNull();
    });

    it('titles each action with its label and gives its controls a fixed text', async () => {
      const guided = { ...ACTION, tourId: 'iam.account.list' };
      const other = {
        ...guided,
        actionId: 'iam.account.create',
        label: 'Create an account',
        kind: 'create' as const,
      };
      const { fixture, service } = await open({ actions: [guided, other] });
      service.ask('q');
      await settle(fixture);

      const groups = $$('assistant-action-group');
      expect(groups.map((group) => group.getAttribute('aria-label'))).toEqual([
        'Open accounts',
        'Create an account',
      ]);
      expect(groups.map((group) => group.textContent)).toEqual([
        expect.stringContaining('Open accounts'),
        expect.stringContaining('Create an account'),
      ]);
      for (const control of $$('assistant-action')) {
        expect(control.textContent?.trim()).toBe('tools.assistant.ActionGo');
      }
      expect($$('assistant-action-guide')).toHaveLength(2);
    });

    it('shows one announcement line under the answer for each field the registry wrote', async () => {
      const { fixture, service } = await open({
        formWrites: [
          { field: 'priority', value: 'EXPRESS' },
          { field: 'tier', value: 'URGENT' },
        ],
        written: ['priority'],
      });
      service.ask('make it express');
      await settle(fixture);

      expect($$('assistant-announcement')).toHaveLength(1);
    });

    it('shows no announcement when the answer wrote nothing', async () => {
      const { fixture, service } = await open();
      service.ask('what does priority mean?');
      await settle(fixture);

      expect($('assistant-announcements')).toBeNull();
    });

    it('shows no action block when the answer offers no action', async () => {
      const { fixture, service } = await open({ actions: [] });
      service.ask('q');
      await settle(fixture);

      expect($('assistant-actions')).toBeNull();
      expect($$('assistant-citation')).toHaveLength(1);
    });

    it('rates useful once and replaces the controls with the rating', async () => {
      const { fixture, service, mutate } = await open();
      service.ask('q');
      await settle(fixture);

      $('assistant-useful')?.click();
      await settle(fixture);

      const rates = mutate.mock.calls.filter(
        ([request]) => request.mutation === rateAssistantAnswerAssistantConversationMutation,
      );
      expect(rates).toHaveLength(1);
      expect($('assistant-useful')).toBeNull();
      expect($('assistant-not-useful')).toBeNull();
      expect($('assistant-rated')).not.toBeNull();
    });

    it('asks for a reason before sending «not useful» and then sends it', async () => {
      const { fixture, service, mutate } = await open();
      service.ask('q');
      await settle(fixture);
      const rates = () =>
        mutate.mock.calls.filter(
          ([request]) => request.mutation === rateAssistantAnswerAssistantConversationMutation,
        );

      $('assistant-not-useful')?.click();
      await settle(fixture);
      expect(rates()).toHaveLength(0);
      expect($$('assistant-reason').length).toBe(3);

      $$('assistant-reason')
        .find((button) => button.dataset['reason'] === 'INCORRECT')
        ?.click();
      await settle(fixture);

      expect(rates()).toHaveLength(1);
      expect(rates()[0][0]).toMatchObject({
        variables: {
          payload: { id: 'turn-1', feedback: 'NOT_USEFUL', feedbackReason: 'INCORRECT' },
        },
      });
      expect($('assistant-rated')).not.toBeNull();
    });

    it('offers the rating only on assistant answers', async () => {
      const { fixture, service, mutate } = await open();
      mutate.mockReturnValue(NEVER);
      service.ask('q');
      await settle(fixture);

      expect($('assistant-useful')).toBeNull();
    });

    it('starts a new conversation from the header button', async () => {
      const { fixture, service } = await open();
      service.ask('q');
      await settle(fixture);
      expect($$('assistant-message').length).toBe(2);

      $('assistant-new-conversation')?.click();
      await settle(fixture);

      expect($$('assistant-message').length).toBe(0);
      expect($('assistant-empty')).not.toBeNull();
      expect($('assistant-chat')).not.toBeNull();
    });

    it('disables the new conversation button while a question is pending', async () => {
      const { fixture, service, mutate } = await open();
      expect($<HTMLButtonElement>('assistant-new-conversation')?.disabled).toBe(false);
      mutate.mockReturnValue(NEVER);
      service.ask('q');
      await settle(fixture);

      expect($<HTMLButtonElement>('assistant-new-conversation')?.disabled).toBe(true);
    });

    it('disables the new conversation button while an action is running', async () => {
      const { fixture, service, run } = await open();
      service.ask('q');
      await settle(fixture);
      run.mockReturnValue(new Promise(() => undefined));
      void service.runAction('turn-1', ACTION, false);
      await settle(fixture);

      expect($<HTMLButtonElement>('assistant-new-conversation')?.disabled).toBe(true);
    });

    describe('stacking above a dialog', () => {
      const container = () => document.querySelector('.cdk-overlay-container') as HTMLElement;
      const chatHost = () =>
        $('assistant-chat')?.closest('.cdk-overlay-pane')?.parentElement as HTMLElement;

      it('moves the chat overlay host after the dialog backdrop when a dialog opens', async () => {
        const { fixture } = await open();
        expect(chatHost().parentElement).toBe(container());

        TestBed.inject(Dialog).open(TestDialog);
        await settle(fixture);

        const backdrop = container().querySelector('.cdk-overlay-backdrop') as HTMLElement;
        expect(backdrop).not.toBeNull();
        expect(container().lastElementChild).toBe(chatHost());
        expect(
          backdrop.compareDocumentPosition(chatHost()) & Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy();
      });

      it('leaves the chat overlay host where it is while the manual help sheet is open', async () => {
        const { fixture, helpOpen } = await open();
        helpOpen.set(true);

        TestBed.inject(Dialog).open(TestDialog);
        await settle(fixture);

        const host = chatHost();
        expect(container().lastElementChild).not.toBe(host);
        expect(
          host.compareDocumentPosition(
            container().querySelector('.cdk-overlay-backdrop') as HTMLElement,
          ) & Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy();
      });
    });
  });
});

describe('ToolsAssistantChat voice controls', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
    document.body.replaceChildren();
    vi.unstubAllGlobals();
  });

  async function openChat(options: Parameters<typeof setup>[0] = {}) {
    const mocks = setup(options);
    const fixture = await mount();
    TestBed.inject(ToolsAssistantService).loadStatus();
    await settle(fixture);
    $('assistant-launcher')?.click();
    await settle(fixture);
    return { fixture, ...mocks };
  }

  /** The session is open: the fake reports what the real service would. */
  async function activate(
    fixture: ComponentFixture<unknown>,
    voice: ReturnType<typeof setup>['voice'],
    state: ToolsAssistantVoiceState,
    mode: ToolsAssistantVoiceMode,
  ): Promise<void> {
    voice.state.set(state);
    voice.mode.set(mode);
    voice.isActive.set(true);
    await settle(fixture);
  }

  describe('the gesture on the wave button chooses the mode', () => {
    const HOLD_MS = 300;
    const press = (el: HTMLElement): void => {
      el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    };
    const release = (el: HTMLElement): void => {
      el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
    };
    const key = (el: HTMLElement, type: 'keydown' | 'keyup', k: string, repeat = false): void => {
      el.dispatchEvent(new KeyboardEvent(type, { key: k, bubbles: true, repeat }));
    };
    const both = { pushToTalk: true, handsFree: true };

    afterEach(() => vi.useRealTimers());

    // The chat is opened with real timers; only the gestures run on the fake clock.
    async function openWithGestureClock(options: Parameters<typeof setup>[0]) {
      const opened = await openChat(options);
      vi.useFakeTimers();
      return opened;
    }

    it('offers no voice button when no mode is enabled: only the send button', async () => {
      await openWithGestureClock({ pushToTalk: false, handsFree: false });

      expect($('assistant-voice-start')).toBeNull();
      expect($('assistant-send')).not.toBeNull();
    });

    it('renders no mode selector', async () => {
      await openWithGestureClock(both);

      expect($('assistant-voice-mode')).toBeNull();
      expect($$('assistant-voice-mode-option')).toEqual([]);
    });

    it('starts hands-free on a click released before the threshold', async () => {
      const { voice } = await openWithGestureClock(both);
      const wave = $('assistant-voice-start')!;

      press(wave);
      vi.advanceTimersByTime(HOLD_MS - 1);
      expect(voice.start).not.toHaveBeenCalled();
      release(wave);

      expect(voice.start).toHaveBeenCalledExactlyOnceWith('hands-free');
      vi.advanceTimersByTime(HOLD_MS * 2);
      expect(voice.start).toHaveBeenCalledOnce();
    });

    it('starts push-to-talk once the press lasts the threshold, and not on release', async () => {
      const { voice } = await openWithGestureClock(both);
      const wave = $('assistant-voice-start')!;

      press(wave);
      vi.advanceTimersByTime(HOLD_MS);
      expect(voice.start).toHaveBeenCalledExactlyOnceWith('push-to-talk');
      release(wave);

      expect(voice.start).toHaveBeenCalledOnce();
    });

    it('records as soon as the session is listening while the button is still held', async () => {
      const { fixture, voice } = await openWithGestureClock(both);
      press($('assistant-voice-start')!);
      vi.advanceTimersByTime(HOLD_MS);
      expect(voice.startRecording).not.toHaveBeenCalled();

      voice.state.set('requesting-mic');
      fixture.detectChanges();
      expect(voice.startRecording).not.toHaveBeenCalled();
      voice.state.set('listening');
      fixture.detectChanges();
      expect(voice.startRecording).toHaveBeenCalledOnce();

      voice.isRecording.set(true);
      release($('assistant-voice-start')!);
      expect(voice.stopRecording).toHaveBeenCalledOnce();
    });

    it('tells the service about a release before the session is ready, and never records after it', async () => {
      const { fixture, voice } = await openWithGestureClock(both);
      const wave = $('assistant-voice-start')!;
      press(wave);
      vi.advanceTimersByTime(HOLD_MS);

      release(wave);
      voice.state.set('listening');
      fixture.detectChanges();

      expect(voice.stopRecording).toHaveBeenCalledOnce();
      expect(voice.startRecording).not.toHaveBeenCalled();
    });

    it('ignores the pointer leaving before the threshold: no mode starts', async () => {
      const { voice } = await openWithGestureClock(both);
      const wave = $('assistant-voice-start')!;

      press(wave);
      wave.dispatchEvent(new PointerEvent('pointerleave', { bubbles: true }));
      vi.advanceTimersByTime(HOLD_MS * 2);

      expect(voice.start).not.toHaveBeenCalled();
    });

    it('stops recording when the pointer leaves while held, and not twice', async () => {
      const { fixture, voice } = await openWithGestureClock(both);
      const wave = $('assistant-voice-start')!;
      press(wave);
      vi.advanceTimersByTime(HOLD_MS);
      voice.state.set('listening');
      fixture.detectChanges();
      voice.isRecording.set(true);

      wave.dispatchEvent(new PointerEvent('pointerleave', { bubbles: true }));
      release(wave);

      expect(voice.stopRecording).toHaveBeenCalledOnce();
    });

    describe('during a push-to-talk exchange', () => {
      async function openPushToTalk(state: ToolsAssistantVoiceState) {
        const opened = await openChat(both);
        await activate(opened.fixture, opened.voice, state, 'push-to-talk');
        vi.useFakeTimers();
        return opened;
      }

      it.each(['connecting', 'requesting-mic', 'listening', 'processing', 'speaking'] as const)(
        'keeps the held voice button as the only control while %s: no Stop, no badge',
        async (state) => {
          await openPushToTalk(state);

          expect($$('assistant-voice-start')).toHaveLength(1);
          expect($('assistant-send')).toBeNull();
          expect($('assistant-voice-stop')).toBeNull();
          expect($('assistant-voice-state')).toBeNull();
        },
      );

      it.each(['processing', 'speaking'] as const)(
        'a new hold while %s stops the session, then opens a new exchange',
        async (state) => {
          const { voice } = await openPushToTalk(state);
          const wave = $('assistant-voice-start')!;

          press(wave);
          vi.advanceTimersByTime(HOLD_MS - 1);
          expect(voice.stop).not.toHaveBeenCalled();
          vi.advanceTimersByTime(1);

          expect(voice.stop).toHaveBeenCalledOnce();
          expect(voice.start).toHaveBeenCalledExactlyOnceWith('push-to-talk');
          expect(voice.stop.mock.invocationCallOrder[0]).toBeLessThan(
            voice.start.mock.invocationCallOrder[0],
          );
        },
      );

      it('a press armed near the end of the answer opens nothing once the session has ended', async () => {
        const { voice, fixture } = await openPushToTalk('speaking');
        const wave = $('assistant-voice-start')!;

        press(wave);
        vi.advanceTimersByTime(HOLD_MS - 100);
        voice.isActive.set(false);
        voice.state.set('idle');
        TestBed.tick();
        vi.advanceTimersByTime(HOLD_MS);

        expect(voice.start).not.toHaveBeenCalled();
        expect(voice.stop).not.toHaveBeenCalled();
        fixture.destroy();
      });

      it.each(['processing', 'speaking'] as const)(
        'a click on the pill while %s stops the session and starts nothing',
        async (state) => {
          const { voice } = await openPushToTalk(state);
          const wave = $('assistant-voice-start')!;

          press(wave);
          release(wave);
          vi.advanceTimersByTime(HOLD_MS * 2);

          expect(voice.stop).toHaveBeenCalledOnce();
          expect(voice.start).not.toHaveBeenCalled();
        },
      );

      it.each(['connecting', 'requesting-mic', 'listening'] as const)(
        'a click on the button while %s does nothing',
        async (state) => {
          const { voice } = await openPushToTalk(state);
          const wave = $('assistant-voice-start')!;

          press(wave);
          release(wave);
          vi.advanceTimersByTime(HOLD_MS * 2);

          expect(voice.stop).not.toHaveBeenCalled();
          expect(voice.start).not.toHaveBeenCalled();
        },
      );

      it('a pointer leaving the pill during the answer is not a click', async () => {
        const { voice } = await openPushToTalk('speaking');
        const wave = $('assistant-voice-start')!;

        press(wave);
        wave.dispatchEvent(new PointerEvent('pointerleave'));
        vi.advanceTimersByTime(HOLD_MS * 2);

        expect(voice.stop).not.toHaveBeenCalled();
      });

      it('does not stop anything on the first hold of an idle chat', async () => {
        const { voice } = await openWithGestureClock(both);

        press($('assistant-voice-start')!);
        vi.advanceTimersByTime(HOLD_MS);

        expect(voice.stop).not.toHaveBeenCalled();
      });

      it('reflects the recording in aria-pressed', async () => {
        const { fixture, voice } = await openPushToTalk('listening');
        expect($('assistant-voice-start')?.getAttribute('aria-pressed')).toBe('false');

        voice.isRecording.set(true);
        fixture.detectChanges();

        expect($('assistant-voice-start')?.getAttribute('aria-pressed')).toBe('true');
      });
    });

    describe('in a hands-free session the pill ends it', () => {
      it.each(['connecting', 'requesting-mic', 'listening', 'processing', 'speaking'] as const)(
        'a click on the pill while %s stops the session and starts nothing',
        async (state) => {
          const { fixture, voice } = await openChat(both);
          await activate(fixture, voice, state, 'hands-free');
          vi.useFakeTimers();
          const pill = $('assistant-voice-start')!;

          press(pill);
          release(pill);
          vi.advanceTimersByTime(HOLD_MS * 2);

          expect(voice.stop).toHaveBeenCalledOnce();
          expect(voice.start).not.toHaveBeenCalled();
        },
      );

      it('a keyboard activation of the pill stops the session too', async () => {
        const { fixture, voice } = await openChat(both);
        await activate(fixture, voice, 'listening', 'hands-free');
        vi.useFakeTimers();
        const pill = $('assistant-voice-start')!;

        key(pill, 'keydown', 'Enter');
        key(pill, 'keyup', 'Enter');
        vi.advanceTimersByTime(HOLD_MS * 2);

        expect(voice.stop).toHaveBeenCalledOnce();
        expect(voice.start).not.toHaveBeenCalled();
      });

      it('holding the pill never turns the session into push-to-talk', async () => {
        const { fixture, voice } = await openChat(both);
        await activate(fixture, voice, 'listening', 'hands-free');
        vi.useFakeTimers();

        press($('assistant-voice-start')!);
        vi.advanceTimersByTime(HOLD_MS * 2);

        expect(voice.start).not.toHaveBeenCalled();
      });

      it.each([
        ['connecting', 'tools.assistant.Voice.Cancel'],
        ['requesting-mic', 'tools.assistant.Voice.Cancel'],
        ['listening', 'tools.assistant.Voice.Stop'],
      ] as const)('names its action in aria-label and title while %s', async (state, label) => {
        const { fixture, voice } = await openChat(both);
        await activate(fixture, voice, state, 'hands-free');

        expect($('assistant-voice-start')?.getAttribute('aria-label')).toContain(label);
        expect($('assistant-voice-start')?.getAttribute('title')).toContain(label);
      });
    });

    describe('keyboard', () => {
      it.each([' ', 'Enter'])('%j pressed and released quickly starts hands-free', async (k) => {
        const { voice } = await openWithGestureClock(both);
        const wave = $('assistant-voice-start')!;

        key(wave, 'keydown', k);
        vi.advanceTimersByTime(HOLD_MS - 1);
        key(wave, 'keyup', k);

        expect(voice.start).toHaveBeenCalledExactlyOnceWith('hands-free');
      });

      it.each([' ', 'Enter'])('%j held for the threshold starts push-to-talk', async (k) => {
        const { voice } = await openWithGestureClock(both);
        const wave = $('assistant-voice-start')!;

        key(wave, 'keydown', k);
        key(wave, 'keydown', k, true);
        vi.advanceTimersByTime(HOLD_MS);
        key(wave, 'keydown', k, true);
        key(wave, 'keyup', k);

        expect(voice.start).toHaveBeenCalledExactlyOnceWith('push-to-talk');
      });

      it('ignores other keys', async () => {
        const { voice } = await openWithGestureClock(both);
        const wave = $('assistant-voice-start')!;

        key(wave, 'keydown', 'a');
        key(wave, 'keyup', 'a');
        vi.advanceTimersByTime(HOLD_MS);

        expect(voice.start).not.toHaveBeenCalled();
      });
    });

    describe('when the gesture names a disabled mode', () => {
      it('hints the hold and opens nothing on a click with only push-to-talk enabled', async () => {
        const { fixture, voice } = await openWithGestureClock({ pushToTalk: true });
        const wave = $('assistant-voice-start')!;

        press(wave);
        release(wave);
        fixture.detectChanges();

        expect(voice.start).not.toHaveBeenCalled();
        expect($('assistant-voice-hint')?.textContent).toContain('tools.assistant.Voice.Speak');
      });

      it('hints the click and opens nothing on a hold with only hands-free enabled', async () => {
        const { fixture, voice } = await openWithGestureClock({ handsFree: true });
        const wave = $('assistant-voice-start')!;

        press(wave);
        vi.advanceTimersByTime(HOLD_MS);
        release(wave);
        fixture.detectChanges();

        expect(voice.start).not.toHaveBeenCalled();
        expect($('assistant-voice-hint')?.textContent).toContain(
          'tools.assistant.Voice.HintHandsFree',
        );
      });

      it('starts the enabled mode with its own gesture and shows no hint', async () => {
        const { fixture, voice } = await openWithGestureClock({ pushToTalk: true });
        const wave = $('assistant-voice-start')!;

        press(wave);
        vi.advanceTimersByTime(HOLD_MS);
        release(wave);
        fixture.detectChanges();

        expect(voice.start).toHaveBeenCalledExactlyOnceWith('push-to-talk');
        expect($('assistant-voice-hint')).toBeNull();
      });
    });

    it('tells both gestures in the label when both modes are enabled', async () => {
      await openWithGestureClock(both);

      expect($('assistant-voice-start')?.getAttribute('aria-label')).toContain(
        'tools.assistant.Voice.StartBoth',
      );
      expect($('assistant-voice-start')?.getAttribute('title')).toContain(
        'tools.assistant.Voice.StartBoth',
      );
    });
  });

  describe('the combined button', () => {
    const both = { pushToTalk: true, handsFree: true };
    const type = async (fixture: ComponentFixture<unknown>, text: string) => {
      const input = $<HTMLTextAreaElement>('assistant-input')!;
      input.value = text;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await settle(fixture);
    };

    it('shows the waves, not the arrow, when the field is empty and voice is on', async () => {
      await openChat(both);

      expect($('assistant-voice-start')).not.toBeNull();
      expect($('assistant-send')).toBeNull();
    });

    it('treats a field with only spaces as empty', async () => {
      const { fixture } = await openChat(both);

      await type(fixture, '   ');

      expect($('assistant-voice-start')).not.toBeNull();
      expect($('assistant-send')).toBeNull();
    });

    it('shows the arrow and sends once the user has typed text', async () => {
      const { fixture, mutate } = await openChat(both);

      await type(fixture, 'how do I create one?');
      expect($('assistant-voice-start')).toBeNull();
      $('assistant-send')!.click();
      await settle(fixture);

      expect(JSON.stringify(mutate.mock.calls)).toContain('how do I create one?');
    });

    it('goes back to the waves when the text is cleared', async () => {
      const { fixture } = await openChat(both);
      await type(fixture, 'hello');

      await type(fixture, '');

      expect($('assistant-voice-start')).not.toBeNull();
      expect($('assistant-send')).toBeNull();
    });

    it('is only the send button when no voice mode is enabled', async () => {
      const { fixture } = await openChat({});
      expect($('assistant-voice-start')).toBeNull();
      expect($<HTMLButtonElement>('assistant-send')?.disabled).toBe(true);

      await type(fixture, 'hello');

      expect($('assistant-voice-start')).toBeNull();
      expect($<HTMLButtonElement>('assistant-send')?.disabled).toBe(false);
    });

    it('renders no separate voice row, Stop button or state badge', async () => {
      const { fixture, voice } = await openChat(both);
      await activate(fixture, voice, 'listening', 'hands-free');

      expect($('assistant-voice')).toBeNull();
      expect($('assistant-voice-stop')).toBeNull();
      expect($('assistant-voice-state')).toBeNull();
    });

    it('puts the voice button inside the input box, where the send button is', async () => {
      await openChat(both);

      const group = $('assistant-voice-start')!.closest('hlm-input-group');
      expect(group?.querySelector('[data-testid="assistant-input"]')).not.toBeNull();
    });

    it('focuses the text area on a click on the empty area beside the voice button', async () => {
      await openChat(both);
      const addon = $('assistant-voice-start')!.closest<HTMLElement>('hlm-input-group-addon')!;

      addon.click();

      expect(document.activeElement).toBe($('assistant-input'));
    });

    it('keeps the voice button focus on a click on that button', async () => {
      await openChat(both);
      const button = $<HTMLButtonElement>('assistant-voice-start')!;
      button.focus();

      button.click();

      expect(document.activeElement).toBe(button);
    });
  });

  describe('during a session', () => {
    const phaseOf = () => $('assistant-voice-start')?.dataset['phase'];

    it('is a plain wave button while idle: no label, dots hidden', async () => {
      await openChat({ handsFree: true });

      expect(phaseOf()).toBe('idle');
      expect($('assistant-voice-label')).toBeNull();
      expect($('assistant-voice-wave')?.dataset['shrunk']).toBe('false');
      expect($('assistant-voice-level')?.dataset['visible']).toBe('false');
    });

    it.each(['connecting', 'requesting-mic'] as const)(
      'while %s the pill says Cancel and a spinner replaces the waves, not the dots',
      async (state) => {
        const { fixture, voice } = await openChat({ handsFree: true });
        await activate(fixture, voice, state, 'hands-free');

        expect(phaseOf()).toBe('opening');
        expect($('assistant-voice-label')?.textContent).toContain('tools.assistant.Voice.Cancel');
        expect($('assistant-voice-wave')?.dataset['shrunk']).toBe('true');
        expect($('assistant-voice-opening')).not.toBeNull();
        expect($('assistant-voice-level')?.dataset['visible']).toBe('false');
      },
    );

    it.each(['listening', 'processing', 'speaking'] as const)(
      'while %s the pill says Stop, not Listening',
      async (state) => {
        const { fixture, voice } = await openChat({ handsFree: true });
        await activate(fixture, voice, state, 'hands-free');

        expect(phaseOf()).toBe('ready');
        expect($('assistant-voice-label')?.textContent).toContain('tools.assistant.Voice.Stop');
        expect($('assistant-voice-label')?.textContent).not.toContain('Listening');
        expect($('assistant-voice-opening')).toBeNull();
        expect($('assistant-voice-level')?.dataset['visible']).toBe('true');
      },
    );

    it.each([
      ['collapsed', (m: { assistant: ToolsAssistantService }) => m.assistant.collapse()],
      [
        'hidden by a guided tour',
        (m: { isTourRunning: { set(value: boolean): void } }) => m.isTourRunning.set(true),
      ],
    ] as const)('stops an open session when the chat is %s', async (_name, hide) => {
      const opened = await openChat({ handsFree: true });
      await activate(opened.fixture, opened.voice, 'listening', 'hands-free');
      expect(opened.voice.stop).not.toHaveBeenCalled();

      hide({ ...opened, assistant: TestBed.inject(ToolsAssistantService) } as never);
      await settle(opened.fixture);

      expect(opened.voice.stop).toHaveBeenCalledOnce();
    });

    it('does not stop anything when the chat is collapsed with no session', async () => {
      const opened = await openChat({ handsFree: true });

      TestBed.inject(ToolsAssistantService).collapse();
      await settle(opened.fixture);

      expect(opened.voice.stop).not.toHaveBeenCalled();
    });

    it('closes an open session at once when the chat is destroyed', async () => {
      const { fixture, voice } = await openChat({ handsFree: true });
      await activate(fixture, voice, 'listening', 'hands-free');
      expect(voice.destroy).not.toHaveBeenCalled();

      fixture.destroy();

      expect(voice.destroy).toHaveBeenCalledOnce();
    });

    it('styles the button through data-voice and returns it to idle after a session', async () => {
      const { fixture, voice } = await openChat({ pushToTalk: true });
      expect($('assistant-voice-start')?.dataset['voice']).toBe('idle');

      await activate(fixture, voice, 'listening', 'push-to-talk');
      expect($('assistant-voice-start')?.dataset['voice']).toBe('active');

      voice.isRecording.set(true);
      await settle(fixture);
      expect($('assistant-voice-start')?.dataset['voice']).toBe('recording');

      voice.isRecording.set(false);
      voice.isActive.set(false);
      voice.state.set('idle');
      await settle(fixture);
      expect($('assistant-voice-start')?.dataset['voice']).toBe('idle');
    });

    it('uses the same Cancel and Stop labels in push-to-talk', async () => {
      const { fixture, voice } = await openChat({ pushToTalk: true });
      await activate(fixture, voice, 'connecting', 'push-to-talk');
      expect($('assistant-voice-label')?.textContent).toContain('tools.assistant.Voice.Cancel');

      voice.state.set('listening');
      await settle(fixture);

      expect($('assistant-voice-label')?.textContent).toContain('tools.assistant.Voice.Stop');
    });

    it.each([
      ['idle', 'tools.assistant.InputPlaceholder'],
      ['connecting', 'tools.assistant.Voice.Placeholder.Connecting'],
      ['requesting-mic', 'tools.assistant.Voice.State.requesting-mic'],
      ['listening', 'tools.assistant.Voice.Placeholder.Listening'],
      ['processing', 'tools.assistant.Voice.State.processing'],
      ['speaking', 'tools.assistant.Voice.State.speaking'],
    ] as const)('shows the %s phase in the text area placeholder', async (state, key) => {
      const { fixture, voice } = await openChat({ handsFree: true });
      if (state !== 'idle') await activate(fixture, voice, state, 'hands-free');

      expect($<HTMLTextAreaElement>('assistant-input')?.placeholder).toBe(key);
    });

    it('restores the normal placeholder when the session ends', async () => {
      const { fixture, voice } = await openChat({ handsFree: true });
      await activate(fixture, voice, 'listening', 'hands-free');

      voice.state.set('idle');
      voice.isActive.set(false);
      await settle(fixture);

      expect($<HTMLTextAreaElement>('assistant-input')?.placeholder).toBe(
        'tools.assistant.InputPlaceholder',
      );
    });

    describe('level indicator', () => {
      const bars = () => $$('assistant-voice-bar');
      const heights = () => bars().map((bar) => Number(bar.getAttribute('height')));
      const ys = () => bars().map((bar) => Number(bar.getAttribute('y')));

      it('draws three 5 px columns with round ends, centred on the 20 px box', async () => {
        const { fixture, voice } = await openChat({ handsFree: true });
        await activate(fixture, voice, 'listening', 'hands-free');

        expect(bars()).toHaveLength(3);
        expect(bars().map((bar) => bar.getAttribute('width'))).toEqual(['5', '5', '5']);
        expect(bars().map((bar) => bar.getAttribute('rx'))).toEqual(['2.5', '2.5', '2.5']);
        expect(heights()).toEqual([5, 5, 5]);
        expect(ys()).toEqual([7.5, 7.5, 7.5]);
      });

      it('grows the columns with the microphone level, keeping them centred', async () => {
        const { fixture, voice } = await openChat({ handsFree: true });
        await activate(fixture, voice, 'listening', 'hands-free');

        voice.levels.set([8, 16, 11]);
        await settle(fixture);

        expect(heights()).toEqual([8, 16, 11]);
        expect(ys()).toEqual([6, 2, 4.5]);
      });

      it('shows dots again when the service reports silence', async () => {
        const { fixture, voice } = await openChat({ handsFree: true });
        await activate(fixture, voice, 'listening', 'hands-free');
        voice.levels.set([8, 16, 11]);
        await settle(fixture);

        voice.levels.set([5, 5, 5]);
        await settle(fixture);

        expect(heights()).toEqual([5, 5, 5]);
      });

      it('respects prefers-reduced-motion: dots only, whatever the level', async () => {
        const { fixture, voice } = await openChat({ handsFree: true, reducedMotion: true });
        await activate(fixture, voice, 'listening', 'hands-free');

        voice.levels.set([8, 16, 11]);
        await settle(fixture);

        expect(heights()).toEqual([5, 5, 5]);
      });
    });
  });

  it('renders the failure of the session translated', async () => {
    const { fixture, voice } = await openChat({ handsFree: true });
    expect($('assistant-voice-error')).toBeNull();

    voice.errorKey.set('tools.assistant.Voice.Error.MIC_DENIED');
    await settle(fixture);

    expect($('assistant-voice-error')?.textContent).toContain(
      'tools.assistant.Voice.Error.MIC_DENIED',
    );
    expect($('assistant-voice-error')?.getAttribute('role')).toBe('alert');
  });
});
