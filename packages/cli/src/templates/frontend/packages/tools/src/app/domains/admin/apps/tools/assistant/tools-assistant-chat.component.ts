import { Dialog } from '@angular/cdk/dialog';
import {
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { CurrentAccountService } from '@aurora/modules/authentication';
import { ManualHelpService } from '@aurora/modules/manual';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideAppWindow,
  lucideAudioLines,
  lucideBookOpen,
  lucideBot,
  lucideCheck,
  lucideCircle,
  lucideMessageSquarePlus,
  lucideMinus,
  lucideRoute,
  lucideSendHorizontal,
  lucideThumbsDown,
  lucideThumbsUp,
} from '@ng-icons/lucide';
import { HlmBubbleImports } from '@spartan-ng/helm/bubble';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmEmptyImports } from '@spartan-ng/helm/empty';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';
import { HlmMessageImports } from '@spartan-ng/helm/message';
import { HlmMessageScrollerImports } from '@spartan-ng/helm/message-scroller';
import { HlmPopoverImports } from '@spartan-ng/helm/popover';
import { HlmSpinner } from '@spartan-ng/helm/spinner';
import { HlmTraceImports } from '@spartan-ng/helm/trace';
import {
  ToolsAssistantConversationFeedbackEnum,
  ToolsAssistantConversationFeedbackReasonEnum,
} from '@src/src/app/aurora.types';
import { VOICE_LEVEL_DOT, type VoiceLevels } from './tools-assistant-voice-level';
import {
  ToolsAssistantVoiceService,
  type ToolsAssistantVoiceMode,
  type ToolsAssistantVoiceState,
} from './tools-assistant-voice.service';
import {
  ToolsAssistantService,
  type ToolsAssistantMessage,
  type ToolsAssistantRating,
  type ToolsAssistantStep,
  type ToolsGuidedAction,
} from './tools-assistant.service';

/** A press at least this long on the wave button is a hold (push-to-talk); shorter is a click. */
const VOICE_HOLD_THRESHOLD_MS = 300;

const DOT_COLUMNS: VoiceLevels = [VOICE_LEVEL_DOT, VOICE_LEVEL_DOT, VOICE_LEVEL_DOT];

/** Text area placeholder per phase of a voice session; the idle one is the normal placeholder. */
const PLACEHOLDER_KEYS: Record<ToolsAssistantVoiceState, string> = {
  idle: 'tools.assistant.InputPlaceholder',
  connecting: 'tools.assistant.Voice.Placeholder.Connecting',
  'requesting-mic': 'tools.assistant.Voice.State.requesting-mic',
  listening: 'tools.assistant.Voice.Placeholder.Listening',
  processing: 'tools.assistant.Voice.State.processing',
  speaking: 'tools.assistant.Voice.State.speaking',
};

/** Questions offered by the empty state; they ask when chosen. Translation keys, not texts. */
const EXAMPLE_QUESTIONS = ['WhatCanIDo', 'HowToCreate', 'WhichPermissions'] as const;

/**
 * Floating, non-modal chat of the manual assistant (design D7): a popover anchored to a launcher
 * button, with no backdrop and no focus trap, so the page behind stays usable. All its state lives
 * in `ToolsAssistantService`, so the conversation survives the component being destroyed (it is
 * hidden while a guided tour runs). Mount it once in the admin layout.
 */
@Component({
  selector: 'au-tools-assistant-chat',
  imports: [
    ReactiveFormsModule,
    TranslocoDirective,
    NgIcon,
    HlmBubbleImports,
    HlmButtonImports,
    HlmCardImports,
    HlmEmptyImports,
    HlmInputGroupImports,
    HlmMessageImports,
    HlmMessageScrollerImports,
    HlmPopoverImports,
    HlmSpinner,
    HlmTraceImports,
  ],
  providers: [
    provideTranslocoScope('tools'),
    provideIcons({
      lucideAppWindow,
      lucideAudioLines,
      lucideBookOpen,
      lucideBot,
      lucideCheck,
      lucideCircle,
      lucideMessageSquarePlus,
      lucideMinus,
      lucideRoute,
      lucideSendHorizontal,
      lucideThumbsDown,
      lucideThumbsUp,
    }),
  ],
  template: `
    <ng-container *transloco="let t; scope: 'tools'">
      @if (assistant.isVisible()) {
        <!-- No backdrop and outside clicks do not close it: the page stays interactive. The focus
             moves into the chat only when the user opened it from the launcher. -->
        <hlm-popover
          [state]="assistant.isOpen() ? 'open' : 'closed'"
          [attachTo]="launcher"
          [closeOnOutsidePointerEvents]="false"
          [autoFocus]="focusOnOpen()"
          align="end"
          sideOffset="8"
          (closed)="assistant.collapse()"
        >
          <button
            #launcher
            data-testid="assistant-launcher"
            type="button"
            class="fixed right-4 bottom-4 rounded-full shadow-lg"
            [attr.aria-label]="t('tools.assistant.Launcher')"
            [attr.aria-expanded]="assistant.isOpen()"
            hlmBtn
            size="icon-lg"
            (click)="toggleFromLauncher()"
          >
            <ng-icon name="lucideBot" />
          </button>

          <ng-template hlmPopoverPortal>
            <hlm-popover-content
              #chat
              data-testid="assistant-chat"
              class="h-[min(34rem,calc(100vh-7rem))] w-[min(92vw,24rem)] gap-0 overflow-hidden p-0"
            >
              <section
                class="h-full gap-0 rounded-none py-0 shadow-none ring-0"
                hlmCard
              >
                <!-- No divider: a fade below the bar lets the conversation dissolve under it. -->
                <header
                  class="after:from-card relative z-10 items-center py-1.5 after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:h-6 after:bg-linear-to-b after:to-transparent"
                  hlmCardHeader
                >
                  <h2 hlmCardTitle>{{ t('tools.assistant.Title') }}</h2>
                  <div hlmCardAction>
                    <button
                      data-testid="assistant-new-conversation"
                      type="button"
                      [attr.aria-label]="t('tools.assistant.NewConversation')"
                      [disabled]="assistant.isPending() || assistant.steps().length > 0"
                      hlmBtn
                      size="icon-sm"
                      variant="ghost"
                      (click)="assistant.newConversation()"
                    >
                      <ng-icon name="lucideMessageSquarePlus" />
                    </button>
                    <button
                      data-testid="assistant-minimize"
                      type="button"
                      [attr.aria-label]="t('tools.assistant.Minimize')"
                      hlmBtn
                      size="icon-sm"
                      variant="ghost"
                      (click)="assistant.collapse()"
                    >
                      <ng-icon name="lucideMinus" />
                    </button>
                  </div>
                </header>

                <div
                  class="flex min-h-0 flex-1 flex-col p-0"
                  hlmCardContent
                >
                  @if (assistant.messages().length === 0) {
                    <hlm-empty data-testid="assistant-empty">
                      <hlm-empty-header>
                        <h3 hlmEmptyTitle>{{ t('tools.assistant.EmptyTitle') }}</h3>
                        <p hlmEmptyDescription>{{ t('tools.assistant.EmptyDescription') }}</p>
                      </hlm-empty-header>
                      <hlm-empty-content>
                        @for (example of examples; track example) {
                          <button
                            data-testid="assistant-example"
                            type="button"
                            hlmBtn
                            size="sm"
                            variant="outline"
                            (click)="assistant.ask(t('tools.assistant.Example.' + example))"
                          >
                            {{ t('tools.assistant.Example.' + example) }}
                          </button>
                        }
                      </hlm-empty-content>
                    </hlm-empty>
                  } @else {
                    <!-- autoScroll keeps the end in view while an answer's footer grows (citations,
                         actions, rating); scrolling up to read releases it. -->
                    <div
                      class="min-h-0 flex-1"
                      autoScroll
                      hlmMessageScrollerProvider
                    >
                      <hlm-message-scroller>
                        <!-- No bottom mask: the floating input box hides the end of the conversation. -->
                        <div
                          class="scroll-fade-none"
                          [aria-label]="t('tools.assistant.ConversationLabel')"
                          hlmMessageScrollerViewport
                        >
                          <div
                            class="gap-4 p-4 pb-12"
                            hlmMessageScrollerContent
                          >
                            @for (message of assistant.messages(); track message.id) {
                              <div
                                [messageId]="message.id"
                                hlmMessageScrollerItem
                              >
                                <hlm-message
                                  data-testid="assistant-message"
                                  [align]="message.role === 'user' ? 'end' : 'start'"
                                >
                                  <hlm-message-content>
                                    <hlm-bubble
                                      [variant]="message.role === 'user' ? 'default' : 'muted'"
                                      [align]="message.role === 'user' ? 'end' : 'start'"
                                    >
                                      <div hlmBubbleContent>{{ message.text }}</div>
                                    </hlm-bubble>
                                    @if (message.announcements.length > 0) {
                                      <!-- What the assistant really wrote into the open form, one line per field. -->
                                      <ul
                                        data-testid="assistant-announcements"
                                        class="text-muted-foreground list-none text-xs"
                                      >
                                        @for (line of message.announcements; track line) {
                                          <li data-testid="assistant-announcement">{{ line }}</li>
                                        }
                                      </ul>
                                    }
                                    @if (message.turnId) {
                                      <hlm-message-footer class="flex-wrap">
                                        @if (message.citations.length > 0) {
                                          <!-- Labelled as the manual, so a citation is not mistaken for the action
                                               that may share its title. -->
                                          <div
                                            data-testid="assistant-citations"
                                            class="text-muted-foreground flex basis-full flex-wrap items-center gap-x-1 text-xs"
                                          >
                                            <ng-icon
                                              name="lucideBookOpen"
                                              aria-hidden="true"
                                            />
                                            <span>{{ t('tools.assistant.CitationsLabel') }}</span>
                                            @for (
                                              citation of message.citations;
                                              track citation.sectionId
                                            ) {
                                              <button
                                                data-testid="assistant-citation"
                                                type="button"
                                                class="px-0"
                                                hlmBtn
                                                size="xs"
                                                variant="link"
                                                (click)="assistant.openCitation(citation)"
                                              >
                                                {{ citation.title }}
                                              </button>
                                              @if (assistant.hasCitationTour(citation)) {
                                                <button
                                                  data-testid="assistant-citation-tour"
                                                  type="button"
                                                  class="px-0"
                                                  [attr.aria-label]="
                                                    t('tools.assistant.CitationTour') +
                                                    ': ' +
                                                    citation.title
                                                  "
                                                  [disabled]="assistant.steps().length > 0"
                                                  hlmBtn
                                                  size="xs"
                                                  variant="link"
                                                  (click)="assistant.startCitationTour(citation)"
                                                >
                                                  <ng-icon
                                                    name="lucideRoute"
                                                    aria-hidden="true"
                                                  />
                                                </button>
                                              }
                                            }
                                          </div>
                                        }
                                        @if (message.actions.length > 0) {
                                          <!-- Each action: its label as a title, then fixed-width controls. Nothing navigates on its
                                               own; the icon tells an action apart from a citation. -->
                                          <div
                                            data-testid="assistant-actions"
                                            class="mt-2 flex basis-full flex-col gap-2"
                                          >
                                            @for (
                                              action of message.actions;
                                              track action.actionId
                                            ) {
                                              <div
                                                data-testid="assistant-action-group"
                                                role="group"
                                                class="flex flex-col"
                                                [attr.aria-label]="action.label"
                                              >
                                                <span class="text-xs font-medium">
                                                  {{ action.label }}
                                                </span>
                                                <!-- The main control never starts a tour; the guide is the user's choice. -->
                                                <div class="flex flex-wrap items-center gap-3">
                                                  <button
                                                    data-testid="assistant-action"
                                                    type="button"
                                                    class="px-0"
                                                    [disabled]="assistant.steps().length > 0"
                                                    hlmBtn
                                                    size="xs"
                                                    variant="link"
                                                    (click)="runAction(message, action, false)"
                                                  >
                                                    <ng-icon
                                                      name="lucideAppWindow"
                                                      aria-hidden="true"
                                                    />
                                                    {{ t('tools.assistant.ActionGo') }}
                                                  </button>
                                                  @if (action.tourId) {
                                                    <button
                                                      data-testid="assistant-action-guide"
                                                      type="button"
                                                      class="px-0"
                                                      [disabled]="assistant.steps().length > 0"
                                                      hlmBtn
                                                      size="xs"
                                                      variant="link"
                                                      (click)="runAction(message, action, true)"
                                                    >
                                                      <ng-icon
                                                        name="lucideRoute"
                                                        aria-hidden="true"
                                                      />
                                                      {{ t('tools.assistant.ActionWithGuide') }}
                                                    </button>
                                                  }
                                                </div>
                                              </div>
                                            }
                                          </div>
                                        }
                                        <!-- The rating takes its own line, below the citations and the actions. -->
                                        <div class="flex basis-full flex-wrap items-center gap-1">
                                          @if (message.rating; as rating) {
                                            <span
                                              data-testid="assistant-rated"
                                              class="text-muted-foreground text-xs"
                                            >
                                              {{ t('tools.assistant.Rated.' + ratedKey(rating)) }}
                                            </span>
                                          } @else if (reasonFor() === message.turnId) {
                                            <!-- Full row: the prompt above, the reasons on their own line. -->
                                            <div class="flex basis-full flex-col gap-2">
                                              <span class="text-muted-foreground mt-0.5 text-xs">
                                                {{ t('tools.assistant.ReasonPrompt') }}
                                              </span>
                                              <div class="flex flex-wrap gap-2">
                                                @for (reason of reasons; track reason) {
                                                  <button
                                                    data-testid="assistant-reason"
                                                    type="button"
                                                    [attr.data-reason]="reason"
                                                    hlmBtn
                                                    size="xs"
                                                    variant="outline"
                                                    (click)="rateNotUseful(message.turnId, reason)"
                                                  >
                                                    {{ t('tools.assistant.Reason.' + reason) }}
                                                  </button>
                                                }
                                              </div>
                                            </div>
                                          } @else {
                                            <button
                                              data-testid="assistant-useful"
                                              type="button"
                                              class="-ms-1.5"
                                              [attr.aria-label]="t('tools.assistant.Useful')"
                                              [disabled]="message.isRating"
                                              hlmBtn
                                              size="icon-xs"
                                              variant="ghost"
                                              (click)="assistant.rateUseful(message.turnId)"
                                            >
                                              <ng-icon name="lucideThumbsUp" />
                                            </button>
                                            <button
                                              data-testid="assistant-not-useful"
                                              type="button"
                                              [attr.aria-label]="t('tools.assistant.NotUseful')"
                                              [disabled]="message.isRating"
                                              hlmBtn
                                              size="icon-xs"
                                              variant="ghost"
                                              (click)="reasonFor.set(message.turnId)"
                                            >
                                              <ng-icon name="lucideThumbsDown" />
                                            </button>
                                          }
                                        </div>
                                      </hlm-message-footer>
                                    }
                                  </hlm-message-content>
                                </hlm-message>
                              </div>
                            }
                            @if (assistant.steps().length > 0) {
                              <div
                                role="status"
                                hlmTrace
                              >
                                @for (step of assistant.steps(); track step.key) {
                                  <div
                                    data-testid="assistant-step"
                                    [attr.data-step-status]="step.status"
                                    [status]="traceStatus(step)"
                                    hlmTraceLine
                                  >
                                    <span hlmTraceIcon>
                                      @switch (step.status) {
                                        @case ('running') {
                                          <hlm-spinner />
                                        }
                                        @case ('done') {
                                          <ng-icon name="lucideCheck" />
                                        }
                                        @default {
                                          <ng-icon name="lucideCircle" />
                                        }
                                      }
                                    </span>
                                    <span hlmTraceTitle>
                                      {{ t('tools.assistant.Step.' + step.key) }}
                                    </span>
                                  </div>
                                }
                              </div>
                            }
                          </div>
                        </div>
                        <button
                          class="data-[direction=end]:bottom-12"
                          [aria-label]="t('tools.assistant.JumpToLatest')"
                          hlmMessageScrollerButton
                        ></button>
                      </hlm-message-scroller>
                    </div>
                  }
                </div>

                <!-- The input box floats: the footer rises 2rem over the conversation, clear in that band
                     (the conversation shows round the box's corners, no straight cut) and solid below it,
                     so nothing scrolls past under the box. The scroller pads and lifts its button to match. -->
                <footer
                  class="relative z-10 -mt-8 flex-col items-stretch gap-2 bg-[linear-gradient(to_bottom,transparent_2rem,var(--card)_2rem)] p-3 pt-0"
                  hlmCardFooter
                >
                  @if (hint(); as hintKey) {
                    <p
                      data-testid="assistant-voice-hint"
                      role="status"
                      class="text-muted-foreground text-xs"
                    >
                      {{ t(hintKey) }}
                    </p>
                  }
                  @if (voice.errorKey(); as errorKey) {
                    <p
                      data-testid="assistant-voice-error"
                      role="alert"
                      class="text-destructive text-xs"
                    >
                      {{ t(errorKey) }}
                    </p>
                  }
                  <hlm-input-group class="bg-card dark:bg-card rounded-2xl">
                    <textarea
                      data-testid="assistant-input"
                      class="max-h-32 min-h-10"
                      [attr.aria-label]="t('tools.assistant.InputPlaceholder')"
                      [formControl]="draft"
                      [placeholder]="t(placeholderKey())"
                      hlmInputGroupTextarea
                      rows="1"
                      (keydown.enter)="onEnter($event)"
                    ></textarea>
                    <hlm-input-group-addon align="block-end">
                      @if (isVoiceButton()) {
                        <!-- One button for the whole voice flow: idle it is the waves (the gesture chooses
                             the mode: click = hands-free, hold = push-to-talk); in a session it becomes a pill.
                             It must stay the same element while a hold opens the session, or the release
                             would never reach it. -->
                        <button
                          data-testid="assistant-voice-start"
                          type="button"
                          class="data-[voice=active]:text-primary data-[voice=active]:bg-primary/12 data-[voice=active]:hover:bg-primary/20 data-[voice=active]:hover:text-primary data-[voice=recording]:text-primary data-[voice=recording]:bg-primary/25 data-[voice=recording]:hover:bg-primary/30 data-[voice=recording]:hover:text-primary ml-auto transition-colors duration-200 data-[voice=active]:h-7 data-[voice=active]:gap-1.5 data-[voice=active]:rounded-lg data-[voice=active]:px-2 data-[voice=recording]:h-7 data-[voice=recording]:gap-1.5 data-[voice=recording]:rounded-lg data-[voice=recording]:px-2 motion-reduce:transition-none"
                          [attr.data-phase]="phase()"
                          [attr.aria-label]="voiceLabel(t)"
                          [attr.title]="voiceLabel(t)"
                          [attr.aria-pressed]="voice.isActive() ? voice.isRecording() : null"
                          [attr.data-voice]="voiceButtonLook()"
                          [size]="voice.isActive() ? 'xs' : 'icon-sm'"
                          [variant]="voice.isActive() ? 'ghost' : 'default'"
                          hlmInputGroupButton
                          (pointerdown)="press()"
                          (pointerup)="release()"
                          (pointerleave)="release(true)"
                          (pointercancel)="release(true)"
                          (blur)="release(true)"
                          (keydown)="onWaveKey($event, true)"
                          (keyup)="onWaveKey($event, false)"
                        >
                          <!-- The waves shrink when the session opens: a spinner while the channel opens,
                               then the level dots. -->
                          <span class="relative grid size-5 shrink-0 place-items-center">
                            @if (phase() === 'opening') {
                              <hlm-spinner
                                data-testid="assistant-voice-opening"
                                aria-hidden="true"
                                class="col-start-1 row-start-1 size-4"
                              />
                            }
                            <ng-icon
                              name="lucideAudioLines"
                              data-testid="assistant-voice-wave"
                              aria-hidden="true"
                              class="col-start-1 row-start-1 transition-all duration-200 motion-reduce:transition-none"
                              [attr.data-shrunk]="voice.isActive()"
                              [class.scale-0]="voice.isActive()"
                              [class.opacity-0]="voice.isActive()"
                              size="20"
                            />
                            <svg
                              data-testid="assistant-voice-level"
                              aria-hidden="true"
                              class="col-start-1 row-start-1 transition-opacity duration-200 motion-reduce:transition-none"
                              [attr.data-visible]="phase() === 'ready'"
                              [class.opacity-0]="phase() !== 'ready'"
                              width="20"
                              height="20"
                              viewBox="0 0 20 20"
                              fill="currentColor"
                            >
                              @for (height of columns(); track $index) {
                                <rect
                                  data-testid="assistant-voice-bar"
                                  [attr.x]="$index * 7.5"
                                  [attr.y]="10 - height / 2"
                                  [attr.height]="height"
                                  width="5"
                                  rx="2.5"
                                />
                              }
                            </svg>
                          </span>
                          @if (voice.isActive()) {
                            <!-- Keyed by the label: a new label is a new element, which fades in. -->
                            @for (key of [labelKey()]; track key) {
                              <span
                                data-testid="assistant-voice-label"
                                class="animate-in fade-in text-xs font-medium whitespace-nowrap duration-200 motion-reduce:animate-none"
                              >
                                {{ t(key) }}
                              </span>
                            }
                          }
                        </button>
                      } @else {
                        <button
                          data-testid="assistant-send"
                          type="button"
                          class="ml-auto"
                          [attr.aria-label]="t('tools.assistant.Send')"
                          [disabled]="assistant.isPending() || !hasText()"
                          hlmInputGroupButton
                          size="icon-sm"
                          variant="default"
                          (click)="send()"
                        >
                          <ng-icon name="lucideSendHorizontal" />
                        </button>
                      }
                    </hlm-input-group-addon>
                  </hlm-input-group>
                </footer>
              </section>
            </hlm-popover-content>
          </ng-template>
        </hlm-popover>
      }
    </ng-container>
  `,
})
export class ToolsAssistantChat {
  protected readonly assistant = inject(ToolsAssistantService);
  protected readonly voice = inject(ToolsAssistantVoiceService);
  private readonly account = inject(CurrentAccountService);
  private readonly manualHelp = inject(ManualHelpService);

  protected readonly examples = EXAMPLE_QUESTIONS;
  protected readonly reasons = Object.values(ToolsAssistantConversationFeedbackReasonEnum);
  protected readonly draft = new FormControl('', { nonNullable: true });
  /** Answer whose «not useful» is waiting for its reason. Local: it is a transient picker. */
  protected readonly reasonFor = signal<string | null>(null);
  protected readonly focusOnOpen = signal(false);
  /** Gesture on the wave button not valid for the enabled modes: names the one that is. */
  protected readonly hint = signal<string | null>(null);
  /**
   * @rule BR-TOOLS-ASSISTANT-USAGE-010
   */
  protected readonly hasVoice = computed(
    () => this.assistant.isPushToTalkEnabled() || this.assistant.isHandsFreeEnabled(),
  );
  private readonly draftText = toSignal(this.draft.valueChanges, { initialValue: '' });
  protected readonly hasText = computed(() => this.draftText().trim().length > 0);
  /**
   * The one button of the input box: the voice button unless the user is writing.
   *
   * @rule BR-TOOLS-ASSISTANT-USAGE-010
   */
  protected readonly isVoiceButton = computed(
    () => this.voice.isActive() || (this.hasVoice() && !this.hasText()),
  );
  /** `opening` is the wait for the channel (cancelable); `ready` is everything after it. */
  protected readonly phase = computed<'idle' | 'opening' | 'ready'>(() => {
    const state = this.voice.state();
    if (state === 'idle') return 'idle';
    return state === 'connecting' || state === 'requesting-mic' ? 'opening' : 'ready';
  });
  private readonly isAnswering = computed(() => {
    const state = this.voice.state();
    return this.voice.mode() === 'push-to-talk' && (state === 'processing' || state === 'speaking');
  });
  protected readonly labelKey = computed(() =>
    this.phase() === 'opening' ? 'tools.assistant.Voice.Cancel' : 'tools.assistant.Voice.Stop',
  );
  protected readonly placeholderKey = computed(() => PLACEHOLDER_KEYS[this.voice.state()]);
  private readonly prefersReducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  protected readonly columns = computed<VoiceLevels>(() =>
    this.prefersReducedMotion ? DOT_COLUMNS : this.voice.levels(),
  );
  /**
   * Drives the pill styling through `data-voice` variants. A dynamic `[class]` on an hlm element
   * is unreliable: Spartan's class manager keeps classes added from outside as base classes, and
   * the pill's `bg-primary/12` outlived the session (measured in the browser, 2026-11-22).
   */
  protected readonly voiceButtonLook = computed(() => {
    if (!this.voice.isActive()) return 'idle';
    return this.voice.isRecording() ? 'recording' : 'active';
  });
  /** The wave button is down: guards the release, which pointerleave and blur may repeat. */
  private isPressed = false;
  private holdTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly chat = viewChild<ElementRef<HTMLElement>>('chat');

  constructor() {
    // Every overlay shares one container and stacks by DOM order, so a dialog opened after the
    // chat paints its backdrop over it. Re-appending the chat's host puts it last again.
    // The help sheet is where the chat's citations are read, so it stays on top of the chat.
    inject(Dialog)
      .afterOpened.pipe(takeUntilDestroyed())
      .subscribe(() => {
        if (this.manualHelp.isOpen()) return;
        const host = this.chat()?.nativeElement.closest('.cdk-overlay-pane')?.parentElement;
        host?.parentElement?.appendChild(host);
      });
    // The launcher's focus request lasts for that opening only: once the chat is collapsed or
    // hidden (a tour), a re-creation of the open popover must not take the focus.
    effect(() => {
      if (!this.assistant.isVisible() || !this.assistant.isOpen()) this.focusOnOpen.set(false);
    });
    // The wave button can vanish while held (the session ends); its release never arrives.
    // A press armed near the end of the answer must not open a session after it.
    effect(() => {
      if (this.voice.isActive()) return;
      this.isPressed = false;
      if (this.holdTimer !== null) clearTimeout(this.holdTimer);
      this.holdTimer = null;
    });
    // The Stop control lives in the chat: a session must not outlive it hidden or collapsed.
    effect(() => {
      if (this.assistant.isVisible() && this.assistant.isOpen()) return;
      untracked(() => {
        if (this.voice.isActive()) this.voice.stop();
      });
    });
    // The voice service is a root singleton: it would keep the mic and socket open after the chat
    // leaves the page (e.g. a sign-out navigation out of the admin layout). A socket kept for a
    // stopped turn goes too: nothing is left to render its answer.
    inject(DestroyRef).onDestroy(() => this.voice.destroy());
    // A hold opens the session before the mic is ready: recording begins once it is listening,
    // if the button is still down.
    effect(() => {
      if (this.voice.state() !== 'listening' || this.voice.mode() !== 'push-to-talk') return;
      untracked(() => {
        if (this.isPressed) this.voice.startRecording();
      });
    });
    // The status query is forbidden without the permission, so it waits for the account's
    // permissions and re-reads when the account (or its permissions) change.
    effect(() => {
      this.account.accountId();
      this.assistant.isPermitted();
      if (this.account.permissionsLoaded()) untracked(() => this.assistant.loadStatus());
    });
  }

  protected toggleFromLauncher(): void {
    this.focusOnOpen.set(true);
    this.assistant.toggle();
  }

  /** Label of the voice button: the gestures when idle, the pill's action once a session is open. */
  protected voiceLabel(t: (key: string) => string): string {
    if (this.voice.isActive()) {
      return t(
        this.voice.mode() === 'hands-free' ? this.labelKey() : 'tools.assistant.Voice.Speak',
      );
    }
    const both = this.assistant.isPushToTalkEnabled() && this.assistant.isHandsFreeEnabled();
    return t(both ? 'tools.assistant.Voice.StartBoth' : 'tools.assistant.Voice.Start');
  }

  protected press(): void {
    // In hands-free the pill is a plain button: pressing it cancels or stops. It acts on the press,
    // not on a click, because the click that follows a press opening the session would end it.
    if (this.voice.isActive() && this.voice.mode() === 'hands-free') {
      this.voice.stop();
      return;
    }
    if (this.isPressed) return;
    this.isPressed = true;
    this.hint.set(null);
    this.holdTimer = setTimeout(() => {
      this.holdTimer = null;
      this.openSession('push-to-talk');
    }, VOICE_HOLD_THRESHOLD_MS);
  }

  /** `isAbort`: the pointer left or the button lost focus, which never counts as a click. */
  protected release(isAbort = false): void {
    if (!this.isPressed) return;
    this.isPressed = false;
    if (this.holdTimer !== null) {
      clearTimeout(this.holdTimer);
      this.holdTimer = null;
      if (isAbort) return;
      if (!this.voice.isActive()) this.openSession('hands-free');
      // The pill says Stop while a push-to-talk exchange is answering: a click ends it at once.
      else if (this.isAnswering()) this.voice.stop();
      return;
    }
    // The service decides: it sends the phrase, or closes a session released before it was ready.
    this.voice.stopRecording();
  }

  protected onWaveKey(event: Event, isDown: boolean): void {
    const { key, repeat } = event as KeyboardEvent;
    if (key !== ' ' && key !== 'Enter') return;
    // Without this the browser also fires a click, and Space scrolls the page.
    event.preventDefault();
    if (isDown) {
      if (!repeat) this.press();
    } else this.release();
  }

  /**
   * The gesture only chooses among the modes the administrator enabled.
   *
   * @rule BR-TOOLS-ASSISTANT-USAGE-010
   */
  private openSession(mode: ToolsAssistantVoiceMode): void {
    const isEnabled =
      mode === 'push-to-talk'
        ? this.assistant.isPushToTalkEnabled()
        : this.assistant.isHandsFreeEnabled();
    if (!isEnabled) {
      this.hint.set(
        mode === 'push-to-talk'
          ? 'tools.assistant.Voice.HintHandsFree'
          : 'tools.assistant.Voice.Speak',
      );
      return;
    }
    // A new hold during the answer cuts it and starts over: the mic was released at the last
    // release, so a fresh connection is the simplest way back to a recording state.
    if (this.voice.isActive()) this.voice.stop();
    void this.voice.start(mode);
  }

  protected onEnter(event: Event): void {
    if ((event as KeyboardEvent).shiftKey) return;
    event.preventDefault();
    this.send();
  }

  protected send(): void {
    const question = this.draft.value;
    if (!question.trim() || this.assistant.isPending()) return;
    this.draft.reset();
    this.assistant.ask(question);
  }

  protected runAction(
    message: ToolsAssistantMessage,
    action: ToolsGuidedAction,
    withTour: boolean,
  ): void {
    if (message.turnId) void this.assistant.runAction(message.turnId, action, withTour);
  }

  protected rateNotUseful(
    turnId: string,
    reason: ToolsAssistantConversationFeedbackReasonEnum,
  ): void {
    this.reasonFor.set(null);
    this.assistant.rateNotUseful(turnId, reason);
  }

  protected ratedKey(rating: ToolsAssistantRating): 'Useful' | 'NotUseful' {
    return rating.feedback === ToolsAssistantConversationFeedbackEnum.USEFUL
      ? 'Useful'
      : 'NotUseful';
  }

  protected traceStatus(step: ToolsAssistantStep): 'running' | 'pending' | undefined {
    return step.status === 'done' ? undefined : step.status;
  }
}
