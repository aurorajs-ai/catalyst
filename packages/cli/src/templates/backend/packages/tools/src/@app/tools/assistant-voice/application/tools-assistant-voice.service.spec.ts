import {
  TOOLS_ASSISTANT_MODEL,
  ToolsAssistantModelError,
  type ToolsAssistantModelStreamEvent,
} from '@app/tools/assistant-usage/domain/index.js';
import { ToolsAskAssistantAssistantUsageHandler } from '@app/tools/assistant-usage/index.js';
import { ManualSearchHandler } from '@aurora/modules/manual/index.js';
import { BadGatewayException, Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import {
  TOOLS_ASSISTANT_STT,
  TOOLS_ASSISTANT_TTS,
  ToolsAssistantVoiceError,
} from '../domain/index.js';
import {
  ToolsAssistantVoiceService,
  type ToolsAssistantVoiceTurnSink,
} from './tools-assistant-voice.service.js';

const principal = {
  accountId: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
  accountUsername: 'maria.lopez',
  roleIds: ['role-1'],
  permissions: ['tools.assistant.ask', 'purchase.invoice.get'],
};
const CONVERSATION_ID = '0b9a5f4e-2f3c-4a3f-8d4e-9a1f1c2d3e4f';
const TRANSCRIPT = 'cómo creo una factura (transcript-marker-7731)';
const FORM = { formId: 'billing.invoice', mode: 'new', fields: [] };
const SCREEN = { screenId: 'billing.invoice' };

const prepared = { turnId: 'turn-1', modelInput: { channel: 'voice' } };
const storedTurn = {
  turnId: 'turn-1',
  answer: 'Abre la pantalla de facturas. Pulsa Nuevo ahora.',
  coverage: 'ANSWERED',
  citations: [{ sectionId: 'sec-1', chapterId: 'c', title: 'Facturas' }],
  actions: [],
  formWrites: [],
  focusField: null,
};

const output = {
  answer: 'Abre la pantalla de facturas. Pulsa Nuevo ahora.',
  coverage: 'ANSWERED',
  citedSectionIds: ['sec-1'],
  chosenActions: [{ actionId: 'act-1', prefill: [] }],
  formWrites: [],
  focusFields: [],
  usage: { inputTokens: 100, outputTokens: 20 },
};

const delta = (text: string): ToolsAssistantModelStreamEvent => ({ type: 'answer-delta', text });
const complete = (overrides: Record<string, unknown> = {}): ToolsAssistantModelStreamEvent =>
  ({ type: 'complete', output: { ...output, ...overrides } }) as ToolsAssistantModelStreamEvent;

const chunkOf = (text: string): Uint8Array => new TextEncoder().encode(text);

function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

describe('ToolsAssistantVoiceService', () => {
  let service: ToolsAssistantVoiceService;
  const stt = { transcribe: vi.fn() };
  const tts = { synthesize: vi.fn() };
  const model = { ask: vi.fn(), askStream: vi.fn() };
  const manualSearch = { main: vi.fn() };
  const ask = { prepare: vi.fn(), finish: vi.fn(), recordFailure: vi.fn() };
  const logSpies: ReturnType<typeof vi.spyOn>[] = [];

  /** Records every sink call in order, as `[name, value]`. */
  function buildSink() {
    const calls: [string, unknown][] = [];
    const sink: ToolsAssistantVoiceTurnSink = {
      transcript: (text) => calls.push(['transcript', text]),
      audio: (chunk) => calls.push(['audio', new TextDecoder().decode(chunk)]),
      audioEnd: () => calls.push(['audioEnd', undefined]),
      turn: (turn) => calls.push(['turn', turn]),
    };
    return { sink, calls, names: () => calls.map(([name]) => name) };
  }

  const input = (overrides: Record<string, unknown> = {}) => ({
    audio: new Uint8Array([1, 2, 3, 4]),
    lang: 'es',
    conversationId: CONVERSATION_ID,
    route: '/billing/invoice',
    form: FORM,
    screen: SCREEN,
    ...overrides,
  });

  const run = (
    overrides: Record<string, unknown> = {},
    sink = buildSink().sink,
    signal = new AbortController().signal,
  ) => service.runTurn(input(overrides), principal, sink, signal);

  /** Each sentence the voice is asked becomes one chunk carrying that text. */
  const ttsSpeaksTheText = () =>
    tts.synthesize.mockImplementation(async function* ({ text }: { text: string }) {
      yield chunkOf(`${text}#1`);
      yield chunkOf(`${text}#2`);
    });

  const modelStreams = (...events: ToolsAssistantModelStreamEvent[]) =>
    model.askStream.mockImplementation(async function* () {
      yield* events;
    });

  beforeEach(async () => {
    vi.clearAllMocks();
    stt.transcribe.mockResolvedValue({ text: TRANSCRIPT });
    manualSearch.main.mockResolvedValue([{ id: 'sec-1' }, { id: 'sec-2' }]);
    ask.prepare.mockResolvedValue(prepared);
    ask.finish.mockResolvedValue(storedTurn);
    ask.recordFailure.mockRejectedValue(new BadGatewayException('provider'));
    ttsSpeaksTheText();
    modelStreams(delta('Abre la pantalla de facturas. Pulsa '), delta('Nuevo ahora.'), complete());

    for (const method of ['log', 'warn', 'error', 'debug', 'verbose', 'fatal'] as const) {
      logSpies.push(vi.spyOn(Logger.prototype, method).mockImplementation(() => undefined));
    }

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsAssistantVoiceService,
        { provide: TOOLS_ASSISTANT_STT, useValue: stt },
        { provide: TOOLS_ASSISTANT_TTS, useValue: tts },
        { provide: TOOLS_ASSISTANT_MODEL, useValue: model },
        { provide: ManualSearchHandler, useValue: manualSearch },
        { provide: ToolsAskAssistantAssistantUsageHandler, useValue: ask },
      ],
    }).compile();

    service = moduleRef.get(ToolsAssistantVoiceService);
  });

  afterEach(() => {
    logSpies.splice(0).forEach((spy) => spy.mockRestore());
  });

  describe('transcribe', () => {
    it('passes the phrase and the language to the port and returns its transcript', async () => {
      stt.transcribe.mockResolvedValue({ text: 'hola' });
      const audio = new Uint8Array([1, 2, 3, 4]);

      const result = await service.transcribe(audio, 'es');

      expect(stt.transcribe).toHaveBeenCalledWith({ audio, lang: 'es' });
      expect(result).toStrictEqual({ text: 'hola' });
    });

    it('turns a foreign adapter failure into a voice error without its text', async () => {
      stt.transcribe.mockRejectedValue(new Error('secret-key-123 rejected'));

      const failure = await service
        .transcribe(new Uint8Array(2), 'es')
        .catch((error: unknown) => error);

      expect(failure).toBeInstanceOf(ToolsAssistantVoiceError);
      expect((failure as Error).message).not.toContain('secret-key-123');
    });

    it('keeps the voice error an adapter already raised', async () => {
      const adapterError = new ToolsAssistantVoiceError('speech to text is not configured');
      stt.transcribe.mockRejectedValue(adapterError);

      await expect(service.transcribe(new Uint8Array(2), 'es')).rejects.toBe(adapterError);
    });
  });

  describe('runTurn', () => {
    it('reports the transcript before the manual search, the ask and the model', async () => {
      const order: string[] = [];
      const { sink } = buildSink();
      const spy: ToolsAssistantVoiceTurnSink = {
        ...sink,
        transcript: (text) => {
          order.push('transcript');
          sink.transcript(text);
        },
      };
      manualSearch.main.mockImplementation(async () => {
        order.push('search');
        return [];
      });
      ask.prepare.mockImplementation(async () => {
        order.push('prepare');
        return prepared;
      });
      model.askStream.mockImplementation(async function* () {
        order.push('model');
        yield complete();
      });

      await run({}, spy);

      expect(order).toEqual(['transcript', 'search', 'prepare', 'model']);
    });

    it.each(['', '   ', '\n'])(
      'asks nothing for an empty transcript (%j): no search, no ask, no model, no audio, no turn',
      async (text) => {
        stt.transcribe.mockResolvedValue({ text });
        const { sink, calls } = buildSink();

        await run({}, sink);

        expect(calls).toEqual([['transcript', text]]);
        expect(manualSearch.main).not.toHaveBeenCalled();
        expect(ask.prepare).not.toHaveBeenCalled();
        expect(model.askStream).not.toHaveBeenCalled();
        expect(tts.synthesize).not.toHaveBeenCalled();
      },
    );

    it('searches the manual with the transcript, the route and the permissions of the principal', async () => {
      await run({ route: '/billing/invoice' });

      expect(manualSearch.main).toHaveBeenCalledWith({
        lang: 'es',
        query: TRANSCRIPT,
        permissions: principal.permissions,
        isFailureLogged: false,
        route: '/billing/invoice',
      });
    });

    it('searches without a route when the phrase carries none', async () => {
      await run({ route: undefined });

      expect(manualSearch.main.mock.calls[0][0].route).toBeUndefined();
    });

    it('prepares the ask with the voice channel, the context of the phrase and the found sections', async () => {
      await run();

      expect(ask.prepare).toHaveBeenCalledWith(
        {
          lang: 'es',
          conversationId: CONVERSATION_ID,
          question: TRANSCRIPT,
          sectionIds: ['sec-1', 'sec-2'],
          form: FORM,
          screen: SCREEN,
          route: '/billing/invoice',
        },
        principal,
        'voice',
      );
      expect(model.askStream).toHaveBeenCalledWith(prepared.modelInput);
    });

    it('synthesizes the sentences in order, one call each, and only the answer text reaches the voice', async () => {
      const { sink, names } = buildSink();

      await run({}, sink);

      expect(tts.synthesize.mock.calls.map(([arg]) => arg)).toEqual([
        { text: 'Abre la pantalla de facturas.', lang: 'es' },
        { text: 'Pulsa Nuevo ahora.', lang: 'es' },
      ]);
      // Nothing of the citations, the actions or the transcript is spoken.
      expect(JSON.stringify(tts.synthesize.mock.calls)).not.toContain('sec-1');
      expect(JSON.stringify(tts.synthesize.mock.calls)).not.toContain('act-1');
      expect(JSON.stringify(tts.synthesize.mock.calls)).not.toContain('transcript-marker');
      expect(names()).toEqual([
        'transcript',
        'audio',
        'audio',
        'audio',
        'audio',
        'audioEnd',
        'turn',
      ]);
    });

    it('speaks the separator of a navigation path as a pause, not as a symbol', async () => {
      const answer =
        'Pulsa Nuevo en la pantalla Buzones (Plataforma > Herramientas > Mailboxes). Luego guarda.';
      modelStreams(delta(answer), complete({ answer }));

      await run();

      expect(tts.synthesize.mock.calls.map(([arg]) => arg)).toEqual([
        {
          text: 'Pulsa Nuevo en la pantalla Buzones (Plataforma, Herramientas, Mailboxes).',
          lang: 'es',
        },
        { text: 'Luego guarda.', lang: 'es' },
      ]);
      // The chat keeps the written route: only the speech changes.
      expect(ask.finish.mock.calls[0][1].answer).toContain('Plataforma > Herramientas');
    });

    it('emits the audio of the sentences in order, one audio end, and the stored turn last with the question', async () => {
      const { sink, calls } = buildSink();

      await run({}, sink);

      expect(calls.filter(([name]) => name === 'audio').map(([, text]) => text)).toEqual([
        'Abre la pantalla de facturas.#1',
        'Abre la pantalla de facturas.#2',
        'Pulsa Nuevo ahora.#1',
        'Pulsa Nuevo ahora.#2',
      ]);
      expect(calls.filter(([name]) => name === 'audioEnd')).toHaveLength(1);
      expect(calls.at(-1)).toEqual(['turn', { ...storedTurn, question: TRANSCRIPT }]);
      expect(ask.finish).toHaveBeenCalledWith(
        prepared,
        expect.objectContaining({ answer: output.answer }),
        principal,
      );
    });

    it('starts the first audio before the model answer is complete', async () => {
      const firstAudio = deferred();
      const { sink, names } = buildSink();
      const spy: ToolsAssistantVoiceTurnSink = {
        ...sink,
        audio: (chunk) => {
          sink.audio(chunk);
          firstAudio.resolve();
        },
      };
      let modelWaitedForAudio = false;
      model.askStream.mockImplementation(async function* () {
        yield delta('Abre la pantalla de facturas. Pulsa Nuevo');
        // The first sentence is complete; the model only goes on once its audio has started.
        await firstAudio.promise;
        modelWaitedForAudio = names().includes('audio');
        yield delta(' ahora.');
        yield complete();
      });

      await run({}, spy);

      expect(modelWaitedForAudio).toBe(true);
    });

    it('stops the speech on cancel: no more audio, no audio end, the voice stream is closed', async () => {
      const controller = new AbortController();
      const { sink, calls, names } = buildSink();
      let closed = false;
      tts.synthesize.mockImplementation(() => ({
        [Symbol.asyncIterator]() {
          let index = 0;
          return {
            next: async () => {
              index += 1;
              if (index > 3) return { done: true, value: undefined };
              return { done: false, value: chunkOf(`c${index}`) };
            },
            return: async () => {
              closed = true;
              return { done: true, value: undefined };
            },
          };
        },
      }));
      const cancelAtFirstAudio: ToolsAssistantVoiceTurnSink = {
        ...sink,
        audio: (chunk) => {
          sink.audio(chunk);
          controller.abort();
        },
      };

      await run({}, cancelAtFirstAudio, controller.signal);

      expect(calls.filter(([name]) => name === 'audio')).toHaveLength(1);
      expect(names()).not.toContain('audioEnd');
      expect(closed).toBe(true);
      expect(tts.synthesize).toHaveBeenCalledTimes(1);
    });

    it('finishes and delivers the whole turn after a cancel: the model stream is consumed to its end', async () => {
      const controller = new AbortController();
      const { sink, calls } = buildSink();
      let completeWasReached = false;
      model.askStream.mockImplementation(async function* () {
        yield delta('Abre la pantalla de facturas. Pulsa Nuevo ahora.');
        controller.abort();
        yield delta(' Y algo más que ya no se dice.');
        completeWasReached = true;
        yield complete({
          answer: 'Abre la pantalla de facturas. Pulsa Nuevo ahora. Y algo más que ya no se dice.',
        });
      });

      await run({}, sink, controller.signal);

      expect(completeWasReached).toBe(true);
      expect(ask.finish).toHaveBeenCalledTimes(1);
      expect(ask.finish.mock.calls[0][1].answer).toContain('Y algo más');
      expect(calls.at(-1)?.[0]).toBe('turn');
      expect(JSON.stringify(tts.synthesize.mock.calls)).not.toContain('Y algo más');
    });

    it('speaks nothing when the speech is cancelled before the first sentence, and still stores the turn', async () => {
      const controller = new AbortController();
      model.askStream.mockImplementation(async function* () {
        controller.abort();
        yield delta('Abre la pantalla de facturas. Pulsa Nuevo ahora.');
        yield complete();
      });
      const { sink, names } = buildSink();

      await run({}, sink, controller.signal);

      expect(tts.synthesize).not.toHaveBeenCalled();
      expect(names()).toEqual(['transcript', 'turn']);
      expect(ask.finish).toHaveBeenCalledTimes(1);
    });

    it('stores the turn for a signal already aborted when the phrase arrives (a disconnect)', async () => {
      const controller = new AbortController();
      controller.abort();
      const { sink } = buildSink();

      await run({}, sink, controller.signal);

      expect(tts.synthesize).not.toHaveBeenCalled();
      expect(ask.finish).toHaveBeenCalledTimes(1);
    });

    it('records the failure and throws its error when the model fails, with no turn and no audio end', async () => {
      const failure = new ToolsAssistantModelError('Unknown coverage.', {
        inputTokens: 90,
        outputTokens: 12,
      });
      model.askStream.mockImplementation(async function* () {
        yield delta('Abre la pantalla de facturas. Pulsa Nuevo');
        throw failure;
      });
      const { sink, names } = buildSink();

      await expect(run({}, sink)).rejects.toBeInstanceOf(BadGatewayException);

      expect(ask.recordFailure).toHaveBeenCalledWith(prepared, failure, principal);
      expect(ask.finish).not.toHaveBeenCalled();
      expect(names()).not.toContain('turn');
      expect(names()).not.toContain('audioEnd');
    });

    it('treats a stream that ends without its complete event as a provider failure', async () => {
      modelStreams(delta('Abre la pantalla de facturas. '));

      await expect(run()).rejects.toBeInstanceOf(BadGatewayException);

      expect(ask.recordFailure).toHaveBeenCalledTimes(1);
      expect(ask.finish).not.toHaveBeenCalled();
    });

    it('lets the refusal of the ask reach the caller before any model call, voice or turn', async () => {
      const refusal = new Error('account limit');
      ask.prepare.mockRejectedValue(refusal);
      const { sink, names } = buildSink();

      await expect(run({}, sink)).rejects.toBe(refusal);

      expect(names()).toEqual(['transcript']);
      expect(model.askStream).not.toHaveBeenCalled();
      expect(tts.synthesize).not.toHaveBeenCalled();
    });

    it('lets a failure to store the turn reach the caller after the speech ended', async () => {
      const notStored = new Error('turn not stored');
      ask.finish.mockRejectedValue(notStored);
      const { sink, names } = buildSink();

      await expect(run({}, sink)).rejects.toBe(notStored);

      expect(names()).toContain('audioEnd');
      expect(names()).not.toContain('turn');
    });

    it('turns a speech-to-text failure into a voice error before anything else runs', async () => {
      stt.transcribe.mockRejectedValue(new Error('secret-key-123'));
      const { sink, calls } = buildSink();

      const failure = await run({}, sink).catch((error: unknown) => error);

      expect(failure).toBeInstanceOf(ToolsAssistantVoiceError);
      expect(calls).toEqual([]);
      expect(manualSearch.main).not.toHaveBeenCalled();
    });

    it('stops speaking when the voice fails, closes the playback once and delivers the turn flagged', async () => {
      tts.synthesize.mockImplementation(async function* () {
        yield chunkOf('first');
        throw new Error('provider said: quota exceeded for key abc');
      });
      const { sink, calls, names } = buildSink();

      await expect(run({}, sink)).resolves.toBeUndefined();

      expect(calls.filter(([name]) => name === 'audio')).toHaveLength(1);
      expect(tts.synthesize).toHaveBeenCalledTimes(1);
      expect(names().filter((name) => name === 'audioEnd')).toHaveLength(1);
      // The chat keeps the answer: the stored turn is delivered carrying the speech failure.
      expect(ask.finish).toHaveBeenCalledTimes(1);
      expect(names().at(-1)).toBe('turn');
      const [, turn] = calls.at(-1) as [string, Record<string, unknown>];
      expect(turn.isSpeechFailed).toBe(true);
      expect(JSON.stringify(turn)).not.toContain('abc');
      expect(JSON.stringify(logSpies.flatMap((spy) => spy.mock.calls))).not.toContain('abc');
    });

    it('delivers a turn without the speech-failure flag when the voice worked', async () => {
      const { sink, calls } = buildSink();

      await run({}, sink);

      const [, turn] = calls.at(-1) as [string, Record<string, unknown>];
      expect(turn.isSpeechFailed).not.toBe(true);
    });

    it('does not flag a speech that was cancelled', async () => {
      const controller = new AbortController();
      // The provider read fails because of the abort: the error reaches the catch with the signal set.
      tts.synthesize.mockImplementation(async function* () {
        yield* [];
        controller.abort();
        throw new Error('closed while cancelling');
      });
      const { sink, calls } = buildSink();

      await expect(run({}, sink, controller.signal)).resolves.toBeUndefined();

      const [, turn] = calls.at(-1) as [string, Record<string, unknown>];
      expect(turn.isSpeechFailed).not.toBe(true);
    });

    it('logs nothing of the transcript or the answer', async () => {
      await run();

      expect(JSON.stringify(logSpies.flatMap((spy) => spy.mock.calls))).not.toMatch(
        /transcript-marker|Abre la pantalla/,
      );
    });
  });
});
