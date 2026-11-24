import { ToolsDrizzleAssistantConversationRepository } from '@app/tools/assistant-conversation/infrastructure/drizzle/tools-drizzle-assistant-conversation.repository.js';
import { Test } from '@nestjs/testing';
import {
  TOOLS_ASSISTANT_STT,
  TOOLS_ASSISTANT_TTS,
  ToolsAssistantVoiceError,
  ToolsAssistantVoiceTurnNotFoundError,
} from '../domain/index.js';
import { ToolsAssistantVoiceService } from './tools-assistant-voice.service.js';

const ACCOUNT_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const TURN_ID = '0b9a5f4e-2f3c-4a3f-8d4e-9a1f1c2d3e4f';

async function collect(stream: AsyncIterable<Uint8Array>): Promise<Uint8Array[]> {
  const chunks: Uint8Array[] = [];
  for await (const chunk of stream) {
    chunks.push(chunk);
  }
  return chunks;
}

describe('ToolsAssistantVoiceService', () => {
  let service: ToolsAssistantVoiceService;
  const stt = { transcribe: vi.fn() };
  const tts = { synthesize: vi.fn() };
  const repository = { get: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsAssistantVoiceService,
        { provide: TOOLS_ASSISTANT_STT, useValue: stt },
        { provide: TOOLS_ASSISTANT_TTS, useValue: tts },
        { provide: ToolsDrizzleAssistantConversationRepository, useValue: repository },
      ],
    }).compile();

    service = moduleRef.get(ToolsAssistantVoiceService);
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

  describe('speak', () => {
    it('reads the turn by id AND account and streams the TTS of its answer only', async () => {
      repository.get.mockResolvedValue([
        {
          id: TURN_ID,
          accountId: ACCOUNT_ID,
          question: 'the question',
          answer: 'the answer',
          citations: [{ title: 'cited' }],
          actions: [{ id: 'act' }],
        },
      ]);
      const chunk = new Uint8Array([0, 1]);
      tts.synthesize.mockImplementation(async function* () {
        yield chunk;
      });

      const chunks = await collect(await service.speak(ACCOUNT_ID, TURN_ID, 'es'));

      expect(repository.get).toHaveBeenCalledWith({
        queryStatement: {
          where: { id: { eq: TURN_ID }, accountId: { eq: ACCOUNT_ID } },
          limit: 1,
        },
      });
      expect(tts.synthesize).toHaveBeenCalledWith({ text: 'the answer', lang: 'es' });
      expect(chunks).toStrictEqual([chunk]);
    });

    it('speaks the separator of a navigation path as a pause, not as a symbol', async () => {
      repository.get.mockResolvedValue([
        {
          id: TURN_ID,
          accountId: ACCOUNT_ID,
          answer: 'Pulsa Nuevo en la pantalla Buzones (Plataforma > Herramientas > Mailboxes).',
        },
      ]);
      tts.synthesize.mockImplementation(async function* () {});

      await collect(await service.speak(ACCOUNT_ID, TURN_ID, 'es'));

      expect(tts.synthesize).toHaveBeenCalledWith({
        text: 'Pulsa Nuevo en la pantalla Buzones (Plataforma, Herramientas, Mailboxes).',
        lang: 'es',
      });
    });

    it('answers TURN_NOT_FOUND and synthesizes nothing when no row matches id and account', async () => {
      repository.get.mockResolvedValue([]);

      const failure = await service
        .speak(ACCOUNT_ID, TURN_ID, 'es')
        .catch((error: unknown) => error);

      expect(failure).toBeInstanceOf(ToolsAssistantVoiceTurnNotFoundError);
      expect((failure as ToolsAssistantVoiceTurnNotFoundError).code).toBe('TURN_NOT_FOUND');
      expect(tts.synthesize).not.toHaveBeenCalled();
    });

    it('turns a failure of the TTS stream into a voice error without its text', async () => {
      repository.get.mockResolvedValue([{ id: TURN_ID, accountId: ACCOUNT_ID, answer: 'a' }]);
      tts.synthesize.mockImplementation(async function* () {
        yield new Uint8Array([0, 1]);
        throw new Error('provider said: quota exceeded for key abc');
      });

      const failure = await collect(await service.speak(ACCOUNT_ID, TURN_ID, 'es')).catch(
        (error: unknown) => error,
      );

      expect(failure).toBeInstanceOf(ToolsAssistantVoiceError);
      expect((failure as Error).message).not.toContain('abc');
    });
  });
});
