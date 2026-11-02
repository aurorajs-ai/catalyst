/**
 * Tests for `canShowImpersonateAction` — the decision logic behind the "Impersonate" action's
 * visibility in `AccountListActionsCell` (design D8 / `frontend-account-impersonation` delta
 * spec, "The account list offers impersonation only to permitted operators").
 */
import { canShowImpersonateAction, type ImpersonateActionSession } from './account.derive';

function session(overrides: Partial<ImpersonateActionSession> = {}): ImpersonateActionSession {
  return {
    hasImpersonatePermission: true,
    isImpersonating: false,
    currentEmail: 'operator@example.com',
    ...overrides,
  };
}

describe('canShowImpersonateAction', () => {
  it('shows the action for a permitted operator viewing another account, in a normal session', () => {
    expect(canShowImpersonateAction('target@example.com', session())).toBe(true);
  });

  it('hides the action when the session lacks the permission', () => {
    expect(
      canShowImpersonateAction('target@example.com', session({ hasImpersonatePermission: false })),
    ).toBe(false);
  });

  it('hides the action while the CURRENT session is itself impersonated, even if permitted', () => {
    expect(
      canShowImpersonateAction(
        'target@example.com',
        session({ hasImpersonatePermission: true, isImpersonating: true }),
      ),
    ).toBe(false);
  });

  it("hides the action on the operator's own row", () => {
    expect(
      canShowImpersonateAction(
        'operator@example.com',
        session({ currentEmail: 'operator@example.com' }),
      ),
    ).toBe(false);
  });

  // Non-tautological guard: proves the three checks are independent, not a single collapsed flag.
  it('requires ALL three conditions together — permitted AND not impersonating AND not own row', () => {
    // permitted + not impersonating + own row → hidden
    expect(
      canShowImpersonateAction('same@example.com', session({ currentEmail: 'same@example.com' })),
    ).toBe(false);
    // permitted + impersonating + other row → hidden
    expect(canShowImpersonateAction('other@example.com', session({ isImpersonating: true }))).toBe(
      false,
    );
    // not permitted + not impersonating + other row → hidden
    expect(
      canShowImpersonateAction('other@example.com', session({ hasImpersonatePermission: false })),
    ).toBe(false);
    // permitted + not impersonating + other row → SHOWN (the only true case)
    expect(canShowImpersonateAction('other@example.com', session())).toBe(true);
  });
});
