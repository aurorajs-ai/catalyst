import { registerPlugin } from '@capacitor/core';
import { AuthBrowser, AuthBrowserRequest, AuthBrowserResult } from '../ports/auth-browser';

interface AuthSessionPlugin {
  open(options: { url: string; returnAddress: string }): Promise<{ callbackUrl: string | null }>;
}

/** The local iOS plugin over `ASWebAuthenticationSession` (`AuthSessionPlugin.swift`). */
const AuthSession = registerPlugin<AuthSessionPlugin>('AuthSession');

export class AuthSessionAuthBrowser extends AuthBrowser {
  override async open(request: AuthBrowserRequest): Promise<AuthBrowserResult> {
    const { callbackUrl } = await AuthSession.open(request);
    return callbackUrl === null ? { kind: 'cancelled' } : { kind: 'callback', url: callbackUrl };
  }
}
