export const TOOLS_ASSISTANT_STT = Symbol('TOOLS_ASSISTANT_STT');
export const TOOLS_ASSISTANT_TTS = Symbol('TOOLS_ASSISTANT_TTS');

/** PCM16 little-endian mono 16 kHz: one whole phrase (VAD end of speech, or the held push-to-talk segment). */
export interface ToolsAssistantSpeechInput {
  audio: Uint8Array;
  lang: string;
}

export interface ToolsAssistantSpeechToText {
  /** Final transcript of the phrase; '' when nothing was understood. No partials. */
  transcribe(input: ToolsAssistantSpeechInput): Promise<{ text: string }>;
}

/** PCM16 little-endian mono 24 kHz for every adapter; an adapter resamples when its voice differs. */
export interface ToolsAssistantTextToSpeech {
  synthesize(input: { text: string; lang: string }): AsyncIterable<Uint8Array>;
}

/**
 * Any failure of a speech provider call, including a missing configuration. The message never carries
 * provider text or keys: adapters write their own wording.
 */
export class ToolsAssistantVoiceError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'ToolsAssistantVoiceError';
  }
}

/** The turn to speak does not exist for the account; an unknown id and a foreign one look the same. */
export class ToolsAssistantVoiceTurnNotFoundError extends ToolsAssistantVoiceError {
  readonly code = 'TURN_NOT_FOUND';

  constructor() {
    super('turn not found');
    this.name = 'ToolsAssistantVoiceTurnNotFoundError';
  }
}
