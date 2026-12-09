import {
  TOOLS_ASSISTANT_MODEL,
  type ToolsAssistantModel,
  type ToolsAssistantModelOutput,
} from '@app/tools/assistant-usage/domain/index.js';
import {
  ToolsAskAssistantAssistantUsageHandler,
  type ToolsAskAssistantPrepared,
  type ToolsAskAssistantPrincipal,
  type ToolsAskAssistantResult,
} from '@app/tools/assistant-usage/index.js';
import { ManualSearchHandler } from '@aurora/modules/manual/index.js';
import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  TOOLS_ASSISTANT_STT,
  TOOLS_ASSISTANT_TTS,
  ToolsAssistantVoiceError,
  type ToolsAssistantSpeechToText,
  type ToolsAssistantTextToSpeech,
} from '../domain/index.js';
import { toolsAssistantSplitSentences } from './tools-assistant-split-sentences.function.js';

/** What one phrase carries: the audio and the context a typed question sends. Never an account. */
export interface ToolsAssistantVoiceTurnInput {
  audio: Uint8Array;
  lang: string;
  conversationId: string;
  /** Route of the screen on display; ranks the manual search. */
  route?: string;
  form?: unknown;
  screen?: unknown;
}

export type ToolsAssistantVoiceTurn = ToolsAskAssistantResult & {
  question: string;
  /** Present and true when the voice failed mid-turn: the answer is whole, its audio is not. */
  isSpeechFailed?: true;
};

/** Where a turn reports to its transport, in the order it happens. */
export interface ToolsAssistantVoiceTurnSink {
  transcript(text: string): void;
  audio(chunk: Uint8Array): void;
  /** Once per turn, after the last sentence; never after a cancel or a model failure. */
  audioEnd(): void;
  /** The stored turn; always the last call of a turn that completed. */
  turn(turn: ToolsAssistantVoiceTurn): void;
}

/** Sentences waiting for the voice; the model stream fills it while the voice drains it. */
class SentenceQueue {
  private readonly items: string[] = [];
  private waiting: ((sentence: string | undefined) => void) | null = null;
  private isClosed = false;

  push(sentence: string): void {
    if (this.isClosed) return;
    if (this.waiting) {
      const resolve = this.waiting;
      this.waiting = null;
      resolve(sentence);
      return;
    }
    this.items.push(sentence);
  }

  /** No more sentences will come; whatever is queued is still delivered. */
  close(): void {
    this.isClosed = true;
    this.waiting?.(undefined);
    this.waiting = null;
  }

  /** Drops what is queued and ends the stream at once. */
  stop(): void {
    this.items.length = 0;
    this.close();
  }

  next(): Promise<string | undefined> {
    const sentence = this.items.shift();
    if (sentence !== undefined) return Promise.resolve(sentence);
    if (this.isClosed) return Promise.resolve(undefined);
    return new Promise((resolve) => {
      this.waiting = resolve;
    });
  }
}

@Injectable()
export class ToolsAssistantVoiceService {
  private readonly logger = new Logger(ToolsAssistantVoiceService.name);

  constructor(
    @Inject(TOOLS_ASSISTANT_STT) private readonly stt: ToolsAssistantSpeechToText,
    @Inject(TOOLS_ASSISTANT_TTS) private readonly tts: ToolsAssistantTextToSpeech,
    @Inject(TOOLS_ASSISTANT_MODEL) private readonly model: ToolsAssistantModel,
    private readonly manualSearch: ManualSearchHandler,
    private readonly ask: ToolsAskAssistantAssistantUsageHandler,
  ) {}

  async transcribe(audio: Uint8Array, lang: string): Promise<{ text: string }> {
    try {
      return await this.stt.transcribe({ audio, lang });
    } catch (error) {
      throw toVoiceError(error, 'speech to text failed');
    }
  }

  /**
   * One whole voice turn: transcript, manual search, the shared ask steps, the model in streaming
   * mode, and the speech of its own `answer` sentence by sentence. The server speaks only what its
   * own model call produced: no text and no turn id come from the client. `signal` cuts the speech
   * only (barge-in, disconnect): the model call still finishes, its usage is recorded and the turn
   * is stored whole. A refusal of the ask, a model failure or a failure to store the turn is thrown
   * to the transport, which maps it to a code.
   *
   * @rule BR-TOOLS-ASSISTANT-USAGE-001 — usage is recorded by `finish` and `recordFailure`.
   * @rule BR-TOOLS-ASSISTANT-USAGE-003 — an interrupted turn is stored whole.
   * @rule BR-TOOLS-ASSISTANT-USAGE-004 — only the `answer` text is spoken; actions and citations
   *   stay in the stored turn for the chat.
   */
  async runTurn(
    input: ToolsAssistantVoiceTurnInput,
    principal: ToolsAskAssistantPrincipal,
    sink: ToolsAssistantVoiceTurnSink,
    signal: AbortSignal,
  ): Promise<void> {
    const { text } = await this.transcribe(input.audio, input.lang);
    sink.transcript(text);
    if (text.trim().length === 0) return;

    const hits = await this.manualSearch.main({
      lang: input.lang,
      query: text,
      permissions: principal.permissions,
      isFailureLogged: false,
      route: input.route,
    });

    const prepared = await this.ask.prepare(
      {
        lang: input.lang,
        conversationId: input.conversationId,
        question: text,
        sectionIds: hits.map(({ id }) => id),
        form: input.form,
        screen: input.screen,
        route: input.route,
      },
      principal,
      'voice',
    );

    const sentences = new SentenceQueue();
    signal.addEventListener('abort', () => sentences.stop(), { once: true });
    if (signal.aborted) sentences.stop();

    const state = { isModelFailed: false };
    // Settled, not raced: a failure to store the turn must not cut the sentences still being spoken.
    const [model, speech] = await Promise.allSettled([
      this.consumeModel(prepared, principal, sentences, state),
      this.speak(sentences, input.lang, signal, sink, state),
    ]);
    if (model.status === 'rejected') throw model.reason;
    const stored = model.value;

    // The answer is stored and delivered, so the chat keeps it; the turn itself tells the client
    // the voice stopped, so no later message can be lost. A cancelled speech is not a failure.
    const isSpeechFailed = speech.status === 'fulfilled' && speech.value;
    sink.turn({ ...stored, question: text, ...(isSpeechFailed ? { isSpeechFailed: true } : {}) });
  }

  /**
   * Reads the model stream to its end, whatever happens to the speech: the sentences go to the
   * queue, the complete answer goes to the shared finish step as soon as it arrives.
   */
  private async consumeModel(
    prepared: ToolsAskAssistantPrepared,
    principal: ToolsAskAssistantPrincipal,
    sentences: SentenceQueue,
    state: { isModelFailed: boolean },
  ): Promise<ToolsAskAssistantResult> {
    const splitter = toolsAssistantSplitSentences();
    let output: ToolsAssistantModelOutput | undefined;

    try {
      for await (const event of this.model.askStream(prepared.modelInput)) {
        if (event.type === 'answer-delta') {
          splitter.push(event.text).forEach((sentence) => sentences.push(sentence));
          continue;
        }

        output = event.output;
        break;
      }
    } catch (error) {
      return this.failModel(prepared, principal, sentences, state, error);
    }

    // A stream that ends without its result spent tokens nobody reported: a provider failure.
    if (!output) {
      return this.failModel(
        prepared,
        principal,
        sentences,
        state,
        new Error('The model stream ended without a result'),
      );
    }

    splitter.flush().forEach((sentence) => sentences.push(sentence));
    sentences.close();
    return this.ask.finish(prepared, output, principal);
  }

  private failModel(
    prepared: ToolsAskAssistantPrepared,
    principal: ToolsAskAssistantPrincipal,
    sentences: SentenceQueue,
    state: { isModelFailed: boolean },
    error: unknown,
  ): Promise<never> {
    state.isModelFailed = true;
    sentences.stop();
    return this.ask.recordFailure(prepared, error, principal);
  }

  /**
   * Synthesizes the queued sentences in order, one call at a time. A cancel stops it between
   * chunks and closes the voice stream. A failure of the voice stops the speech only and is
   * returned (`true`), logged by name: `runTurn` flags the delivered turn with it.
   */
  private async speak(
    sentences: SentenceQueue,
    lang: string,
    signal: AbortSignal,
    sink: ToolsAssistantVoiceTurnSink,
    state: { isModelFailed: boolean },
  ): Promise<boolean> {
    let isSpeechFailed = false;

    try {
      for (let sentence = await sentences.next(); sentence !== undefined;) {
        if (signal.aborted) return false;
        await this.synthesizeSentence(sentence, lang, signal, sink);
        if (signal.aborted) return false;
        sentence = await sentences.next();
      }
    } catch (error) {
      isSpeechFailed = !signal.aborted;
      // The voice stops here; the provider text never reaches a log.
      this.logger.error(
        `Assistant speech failed (${error instanceof Error ? error.name : 'unknown'})`,
      );
    }

    if (!signal.aborted && !state.isModelFailed) sink.audioEnd();
    return isSpeechFailed;
  }

  private async synthesizeSentence(
    sentence: string,
    lang: string,
    signal: AbortSignal,
    sink: ToolsAssistantVoiceTurnSink,
  ): Promise<void> {
    const iterator = this.tts
      .synthesize({ text: toSpokenText(sentence), lang })
      [Symbol.asyncIterator]();

    try {
      for (;;) {
        const chunk = await iterator.next();
        if (chunk.done || signal.aborted) return;
        sink.audio(chunk.value);
      }
    } finally {
      // Closing an iterator that already ended is a no-op; an open one cancels its provider read.
      await iterator.return?.();
    }
  }
}

// The answer cites a navigation path as the assistant prompt sends it, `A > B > C`, which reads
// well on screen but which a TTS engine speaks as "greater than": the voice turns it into a pause.
function toSpokenText(answer: string): string {
  return answer.replaceAll(' > ', ', ');
}

// A foreign error may carry provider text or keys: only the fixed message leaves.
function toVoiceError(error: unknown, message: string): ToolsAssistantVoiceError {
  return error instanceof ToolsAssistantVoiceError ? error : new ToolsAssistantVoiceError(message);
}
