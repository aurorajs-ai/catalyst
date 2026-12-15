import { effect, inject, Injectable, signal, untracked } from '@angular/core';
import { SessionStore } from '../authentication/session-store';
import { PermissionSource } from './ports/permission-source';

export type AccountStatus = 'idle' | 'loading' | 'loaded' | 'unavailable';
export type AccountLoadOutcome = 'loaded' | 'unavailable';

/**
 * The permissions of the signed-in account. They decide which processes the application offers;
 * OAuth scopes never do. A failed load is `unavailable`, which is not the same as holding no
 * permission: the session stays and the caller offers a retry.
 */
@Injectable({ providedIn: 'root' })
export class CurrentAccount {
  private readonly source = inject(PermissionSource);
  private readonly session = inject(SessionStore);

  private readonly currentStatus = signal<AccountStatus>('idle');
  private readonly held = signal<readonly string[]>([]);
  readonly status = this.currentStatus.asReadonly();
  readonly permissions = this.held.asReadonly();

  private flight: Promise<AccountLoadOutcome> | null = null;
  /** Counts the sessions that ended, so an answer meant for a previous one is dropped. */
  private epoch = 0;

  constructor() {
    effect(() => {
      if (this.session.tokens() === null) untracked(() => this.forget());
    });
  }

  /** Asks the server, sharing the request among callers that arrive while it runs. */
  load(): Promise<AccountLoadOutcome> {
    if (this.flight) return this.flight;
    const flight = this.request().finally(() => {
      // A session that ended meanwhile already cleared it, and a newer request may have taken its place
      if (this.flight === flight) this.flight = null;
    });
    this.flight = flight;
    return flight;
  }

  async ensureLoaded(): Promise<AccountLoadOutcome> {
    return this.currentStatus() === 'loaded' ? 'loaded' : this.load();
  }

  private async request(): Promise<AccountLoadOutcome> {
    const epoch = this.epoch;
    const hadLoaded = this.currentStatus() === 'loaded';
    if (!hadLoaded) this.currentStatus.set('loading');
    try {
      const permissions = await this.source.load();
      if (epoch !== this.epoch) return 'unavailable';
      this.held.set([...permissions]);
      this.currentStatus.set('loaded');
      return 'loaded';
    } catch {
      if (epoch !== this.epoch) return 'unavailable';
      // A failed refresh does not take away what the account already proved to hold
      if (!hadLoaded) this.currentStatus.set('unavailable');
      return 'unavailable';
    }
  }

  private forget(): void {
    this.epoch += 1;
    this.flight = null;
    this.held.set([]);
    this.currentStatus.set('idle');
  }
}
