import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from 'environments/environment';
import type { Observable } from 'rxjs';
import {
  SESSION_KEY_HEADER,
  SessionStore,
  type BrowserSessionState,
} from './session-store.service';

/** The session read and the sign-out need the header, and the backend ignores its value. */
const NO_KEY = 'none';

/** The `/auth/*` endpoints of the own backend that open, read, change and end the session. */
@Injectable()
export class BrowserSessionApi {
  private readonly http = inject(HttpClient);
  private readonly sessionStore = inject(SessionStore);

  state(): Observable<BrowserSessionState> {
    return this.http.get<BrowserSessionState>(this.url('session'), this.options());
  }

  /** Redeems the code of the callback; the answer also sets the session cookie. */
  exchange(code: string, state: string): Observable<BrowserSessionState> {
    return this.http.post<BrowserSessionState>(
      this.url('token'),
      { code, state },
      { withCredentials: true },
    );
  }

  logout(): Observable<{ ok: boolean }> {
    return this.http.post<{ ok: boolean }>(this.url('logout'), {}, this.options());
  }

  impersonate(targetAccountId: string): Observable<BrowserSessionState> {
    return this.http.post<BrowserSessionState>(
      this.url('impersonation'),
      { targetAccountId },
      this.options(),
    );
  }

  stopImpersonation(): Observable<BrowserSessionState> {
    return this.http.delete<BrowserSessionState>(this.url('impersonation'), this.options());
  }

  private url(path: string): string {
    return `${environment.api.rest}/auth/${path}`;
  }

  private options() {
    return {
      withCredentials: true,
      headers: { [SESSION_KEY_HEADER]: this.sessionStore.identityKey() ?? NO_KEY },
    };
  }
}
