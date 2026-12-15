import { inject, Injectable, signal } from '@angular/core';
import { FIRST_RUN_CLEANUP } from './authentication.tokens';
import type { FirstRunCleanup } from './first-run-cleanup';
import { SessionStorage } from './ports/session-storage';

export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

const SESSION_KEY = 'session';

/**
 * The session in memory, backed by `SessionStorage`. Hydrated once before the first navigation, so
 * a guard reads `tokens()` synchronously. Nothing here logs: a token must never reach a log.
 */
@Injectable({
  providedIn: 'root',
  useFactory: () => new SessionStore(inject(SessionStorage), inject(FIRST_RUN_CLEANUP)),
})
export class SessionStore {
  private readonly current = signal<Tokens | null>(null);
  readonly tokens = this.current.asReadonly();

  constructor(
    private readonly storage: SessionStorage,
    private readonly firstRun: FirstRunCleanup,
  ) {}

  async hydrate(): Promise<void> {
    await this.firstRun.run();
    this.current.set(parseTokens(await this.readStored()));
  }

  /**
   * A value the platform cannot decrypt (a Keystore key that did not come along with the data)
   * rejects the read. It is no session; keeping it would reject again at every start.
   */
  private async readStored(): Promise<string | null> {
    try {
      return await this.storage.get(SESSION_KEY);
    } catch {
      await this.storage.remove(SESSION_KEY);
      return null;
    }
  }

  /** Memory first: a `clear()` that arrives during the write must be the last word. */
  async save(tokens: Tokens): Promise<void> {
    this.current.set(tokens);
    await this.storage.set(SESSION_KEY, JSON.stringify(tokens));
  }

  async clear(): Promise<void> {
    this.current.set(null);
    await this.storage.remove(SESSION_KEY);
  }
}

function parseTokens(raw: string | null): Tokens | null {
  if (raw === null) return null;
  try {
    const value = JSON.parse(raw) as Partial<Tokens>;
    return typeof value.accessToken === 'string' && typeof value.refreshToken === 'string'
      ? { accessToken: value.accessToken, refreshToken: value.refreshToken }
      : null;
  } catch {
    return null;
  }
}
