import { effect, inject, Injectable, signal, untracked } from '@angular/core';
import { SessionStore } from '../authentication/session-store';
import { AppLanguage } from '../lang';
import { AccountSource } from './ports/account-source';

export type AccountStatus = 'idle' | 'loading' | 'loaded' | 'unavailable';
export type AccountLoadOutcome = 'loaded' | 'unavailable';

/**
 * The signed-in account: its permissions and its language. The permissions decide which processes
 * the application offers; OAuth scopes never do. A failed load is `unavailable`, which is not the
 * same as holding no permission: the session stays and the caller offers a retry. The language is
 * a courtesy: when it cannot be applied the current one stays and the load is not affected.
 */
@Injectable({ providedIn: 'root' })
export class CurrentAccount {
  private readonly source = inject(AccountSource);
  private readonly session = inject(SessionStore);
  private readonly language = inject(AppLanguage);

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
      const { permissions, language } = await this.source.load();
      if (epoch !== this.epoch) return 'unavailable';
      this.held.set([...permissions]);
      this.currentStatus.set('loaded');
      await this.applyLanguage(language, epoch);
      return 'loaded';
    } catch {
      if (epoch !== this.epoch) return 'unavailable';
      // A failed refresh does not take away what the account already proved to hold
      if (!hadLoaded) this.currentStatus.set('unavailable');
      return 'unavailable';
    }
  }

  private async applyLanguage(lang: string | null, epoch: number): Promise<void> {
    if (lang === null) return;
    try {
      await this.language.switchTo(lang, () => epoch === this.epoch);
    } catch {
      // The interface keeps the language it had: nothing here is worth failing the load for
    }
  }

  private forget(): void {
    this.epoch += 1;
    this.flight = null;
    this.held.set([]);
    this.currentStatus.set('idle');
    // One account must not leave its language to the next one that signs in
    this.language.useDevice();
  }
}
