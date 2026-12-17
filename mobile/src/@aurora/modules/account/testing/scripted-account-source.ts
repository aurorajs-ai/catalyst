import { AccountSnapshot, AccountSource } from '../ports/account-source';

/**
 * Answers each call with the next scripted outcome: a list of permissions, a full snapshot or a
 * network failure.
 */
export class ScriptedAccountSource extends AccountSource {
  calls = 0;
  /** While true, an answer waits for `release()`. */
  hold = false;
  private gate: (() => void) | null = null;

  constructor(
    private readonly script: ReadonlyArray<readonly string[] | AccountSnapshot | 'network-error'>,
  ) {
    super();
  }

  release(): void {
    this.hold = false;
    this.gate?.();
  }

  override async load(): Promise<AccountSnapshot> {
    const outcome = this.script[Math.min(this.calls, this.script.length - 1)];
    this.calls += 1;
    if (this.hold) await new Promise<void>((resolve) => (this.gate = resolve));
    if (outcome === 'network-error') throw new TypeError('Failed to fetch');
    return 'permissions' in outcome ? outcome : { permissions: outcome, language: null };
  }
}
