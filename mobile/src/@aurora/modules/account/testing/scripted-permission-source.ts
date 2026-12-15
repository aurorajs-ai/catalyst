import { PermissionSource } from '../ports/permission-source';

/** Answers each call with the next scripted outcome: a list of permissions or a network failure. */
export class ScriptedPermissionSource extends PermissionSource {
  calls = 0;
  /** While true, an answer waits for `release()`. */
  hold = false;
  private gate: (() => void) | null = null;

  constructor(private readonly script: ReadonlyArray<readonly string[] | 'network-error'>) {
    super();
  }

  release(): void {
    this.hold = false;
    this.gate?.();
  }

  override async load(): Promise<readonly string[]> {
    const outcome = this.script[Math.min(this.calls, this.script.length - 1)];
    this.calls += 1;
    if (this.hold) await new Promise<void>((resolve) => (this.gate = resolve));
    if (outcome === 'network-error') throw new TypeError('Failed to fetch');
    return outcome;
  }
}
