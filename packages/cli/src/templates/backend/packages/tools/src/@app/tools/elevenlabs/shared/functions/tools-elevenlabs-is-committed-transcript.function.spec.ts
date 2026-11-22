import { toolsElevenLabsIsCommittedTranscript } from './tools-elevenlabs-is-committed-transcript.function.js';

describe('toolsElevenLabsIsCommittedTranscript', () => {
  it('accepts a committed transcript, empty text included', () => {
    expect(
      toolsElevenLabsIsCommittedTranscript({ message_type: 'committed_transcript', text: 'hi' }),
    ).toBe(true);
    expect(
      toolsElevenLabsIsCommittedTranscript({ message_type: 'committed_transcript', text: '' }),
    ).toBe(true);
  });

  it.each([
    ['null', null],
    ['a string', 'committed_transcript'],
    ['another message type', { message_type: 'partial_transcript', text: 'hi' }],
    ['text that is not a string', { message_type: 'committed_transcript', text: 42 }],
    ['no text', { message_type: 'committed_transcript' }],
  ])('rejects %s', (_name, value) => {
    expect(toolsElevenLabsIsCommittedTranscript(value)).toBe(false);
  });
});
