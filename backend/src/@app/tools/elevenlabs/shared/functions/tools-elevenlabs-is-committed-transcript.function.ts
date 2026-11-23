export interface ToolsElevenLabsCommittedTranscript {
  message_type: 'committed_transcript';
  text: string;
}

/** Narrows a provider event, which arrives as unvalidated JSON, to the one shape the adapter reads. */
export function toolsElevenLabsIsCommittedTranscript(
  value: unknown,
): value is ToolsElevenLabsCommittedTranscript {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  return (
    'message_type' in value &&
    value.message_type === 'committed_transcript' &&
    'text' in value &&
    typeof value.text === 'string'
  );
}
