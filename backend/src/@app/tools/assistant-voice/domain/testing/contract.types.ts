export interface ContractCase {
  name: string;
  run: () => Promise<void>;
}

/** What the faked transport of the adapter under test does for a case. */
export type SpeechToTextScenario =
  | { kind: 'transcript'; text: string }
  | { kind: 'provider-failure'; providerText: string }
  | { kind: 'missing-configuration' };

export type TextToSpeechScenario =
  | { kind: 'chunks'; chunks: Uint8Array[] }
  | { kind: 'provider-failure'; providerText: string }
  | { kind: 'missing-configuration' };

/** Every text an error exposes: its message and the messages down its cause chain. */
export function visibleErrorText(error: Error): string {
  const parts: string[] = [error.message];
  let cause: unknown = error.cause;
  while (cause !== undefined && cause !== null) {
    parts.push(cause instanceof Error ? cause.message : String(cause));
    cause = cause instanceof Error ? cause.cause : undefined;
  }
  return parts.join('\n');
}
