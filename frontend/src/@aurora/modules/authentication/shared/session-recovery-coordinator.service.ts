import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { toast } from '@spartan-ng/brain/sonner';
import { firstValueFrom } from 'rxjs';
import { startSignIn } from './authorization-request';
import { BrowserSessionApi } from './browser-session.api';
import { LandingResolverService } from './landing-resolver.service';
import { SessionStore, type BrowserSessionState } from './session-store.service';

/** What an operation failed for, when the reason is the session. */
export type SessionFailure = 'ended' | 'identity-changed' | 'unavailable';

/** `null` for any other error, which keeps its normal handling. The `message` is never read. */
export const sessionFailureOf = (statusCode: unknown, error: unknown): SessionFailure | null => {
  if (statusCode === 401 && error === 'invalid_token') return 'ended';
  if (statusCode === 409 && error === 'session_identity_changed') return 'identity-changed';
  if (statusCode === 503 && error === 'session_unavailable') return 'unavailable';
  return null;
};

/** Shared with the header: both can speak about one end of an impersonation, and one notice stays. */
export const IMPERSONATION_ENDED_TOAST_ID = 'aurora-impersonation-ended';

/** One toast id: concurrent failures replace the notice instead of stacking it. */
const UNAVAILABLE_TOAST_ID = 'aurora-session-unavailable';

/**
 * The single owner of what the user sees when an operation fails for a session reason. It never
 * sends an operation again: the backend renews the tokens before it runs one. The Apollo
 * `ErrorLink` MUST resolve it lazily through a captured `Injector`, so the Apollo client does not
 * depend on it at construction.
 */
@Injectable()
export class SessionRecoveryCoordinatorService {
  private readonly sessionStore = inject(SessionStore);
  private readonly api = inject(BrowserSessionApi);
  private readonly landingResolver = inject(LandingResolverService);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  private followFlight: Promise<void> | null = null;
  /** The identity key for which the user already read a notice of an identity change. */
  private notifiedKey: string | null = null;

  /** @param sentKey the identity key that the failed operation was sent with. */
  handle(failure: SessionFailure, sentKey: string | null): void {
    if (failure === 'unavailable') return this.notifyUnavailable();
    // Without a session there is nothing left to tell: the end of it was already announced.
    if (!this.sessionStore.authenticated()) return;
    if (failure === 'ended') return this.endSession();

    this.followIdentityChange(sentKey);
  }

  /**
   * For a channel that refuses the credential without saying why (the voice socket): the session
   * state tells. Resolves `true` when it is a session matter, which is announced here, and `false`
   * when the session still holds the identity that was sent.
   */
  async explainRefusal(sentKey: string | null): Promise<boolean> {
    if (this.sessionStore.authenticated() && sentKey === this.sessionStore.identityKey()) {
      let state: BrowserSessionState;
      try {
        state = await firstValueFrom(this.api.state());
      } catch {
        this.notifyUnavailable();
        return true;
      }
      if (state.isAuthenticated && state.identityKey === sentKey) return false;
      this.handle(state.isAuthenticated ? 'identity-changed' : 'ended', sentKey);
    } else {
      this.handle('identity-changed', sentKey);
    }
    return true;
  }

  notifyUnavailable(): void {
    toast.info(this.transloco.translate('navigation.Session.UnavailableNotice'), {
      id: UNAVAILABLE_TOAST_ID,
      // A first read that failed left the route blocked: the notice is all the page shows.
      ...(!this.sessionStore.isLoaded() && {
        duration: Number.POSITIVE_INFINITY,
        action: {
          label: this.transloco.translate('navigation.Session.Retry'),
          onClick: () => window.location.reload(),
        },
      }),
    });
  }

  private endSession(): void {
    this.sessionStore.clear();
    toast.info(this.transloco.translate('navigation.Session.ExpiredNotice'));
    startSignIn(this.router.url);
  }

  private followIdentityChange(sentKey: string | null): void {
    if (this.followFlight) return;

    const currentKey = this.sessionStore.identityKey();
    if (sentKey !== currentKey) {
      // This tab already left that identity; only an operation nobody was told about is news.
      if (this.notifiedKey === currentKey) return;
      this.notifiedKey = currentKey;
      toast.info(this.transloco.translate('navigation.Session.OperationNotCompletedNotice'));
      return;
    }

    const previousActorId = this.sessionStore.actorAccountId();
    this.followFlight = firstValueFrom(this.api.state())
      .then(
        (state) => this.adopt(state, previousActorId),
        () => this.notifyUnavailable(),
      )
      .finally(() => (this.followFlight = null));
  }

  private adopt(state: BrowserSessionState, previousActorId: string | null): void {
    if (!state.isAuthenticated) return this.endSession();

    this.sessionStore.set(state);
    this.notifiedKey = state.identityKey;

    const impersonationEnded =
      previousActorId !== null &&
      state.actorAccountId === null &&
      state.accountId === previousActorId;
    toast.info(
      this.transloco.translate(
        impersonationEnded
          ? 'navigation.Impersonation.EndedNotice'
          : 'navigation.Session.IdentityChangedNotice',
      ),
      impersonationEnded ? { id: IMPERSONATION_ENDED_TOAST_ID } : undefined,
    );
    // Reloads the account and its permissions, then lands on a route of the new identity.
    this.landingResolver.apply(null);
  }
}
