import { computed, Injectable, signal } from '@angular/core';

/** The answer of the session endpoints of the backend; the five keys are always present. */
export interface BrowserSessionState {
  isAuthenticated: boolean;
  accountId: string | null;
  /** The operator of an impersonated session, `null` otherwise. */
  actorAccountId: string | null;
  identityKey: string | null;
  expiresAt: string | null;
}

/** The header that carries the identity key of the session to the own backend. */
export const SESSION_KEY_HEADER = 'X-Aurora-Session';

/**
 * Where earlier versions stored the active and the stashed credentials.
 * COMPAT: remove when every environment is on catalyst-cli > 7.0.0. The constructor deletes them.
 */
const LEGACY_CREDENTIAL_KEYS = ['credentials', 'originCredentials'] as const;

const ANONYMOUS_STATE: BrowserSessionState = {
  isAuthenticated: false,
  accountId: null,
  actorAccountId: null,
  identityKey: null,
  expiresAt: null,
};

/**
 * The state of the browser session, as the backend reported it, in memory only. It has no
 * transport dependency, so the Apollo factory can inject it without a cycle (HR-PORTS-001).
 */
@Injectable()
export class SessionStore {
  private readonly state = signal<BrowserSessionState | null>(null);

  /** `false` until the backend state is known; a failed read leaves it `false`. */
  readonly isLoaded = computed(() => this.state() !== null);
  readonly authenticated = computed(() => this.state()?.isAuthenticated ?? false);
  readonly accountId = computed(() => this.state()?.accountId ?? null);
  readonly actorAccountId = computed(() => this.state()?.actorAccountId ?? null);
  readonly identityKey = computed(() => this.state()?.identityKey ?? null);
  readonly expiresAt = computed(() => this.state()?.expiresAt ?? null);
  readonly isImpersonating = computed(() => this.actorAccountId() !== null);

  constructor() {
    LEGACY_CREDENTIAL_KEYS.forEach((key) => localStorage.removeItem(key));
  }

  set(state: BrowserSessionState): void {
    this.state.set(state);
  }

  /** The session ended: the state is known and anonymous. */
  clear(): void {
    this.state.set(ANONYMOUS_STATE);
  }
}
