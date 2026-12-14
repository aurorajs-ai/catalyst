/**
 * Unit tests for OAuthAuthorizeController.
 *
 * Controller-level tests use a mock `res` object (spies for setHeader / redirect) to
 * assert that the no-store cache header is always emitted — even though @Res() disables
 * the NestJS route-level @Header() metadata (passthrough: true is not set). The
 * controller must call res.setHeader() explicitly.
 *
 * The controller is instantiated directly (not via TestingModule) with mocked
 * dependencies, so this unit test does not need to wire the guard chain's own
 * dependencies (ConfigService, CACHE_MANAGER, …).
 */
import type { OAuthAuthorizeHandler, OAuthHubSessionService } from '@app/o-auth/flows/index.js';
import type { Request, Response } from 'express';
import type { Mock, Mocked } from 'vitest';
import { OAuthAuthorizeController } from './o-auth-authorize.controller.js';

// ---------------------------------------------------------------------------
// Controller-level tests: Cache-Control header and redirect behaviour
// ---------------------------------------------------------------------------

describe('OAuthAuthorizeController', () => {
  let controller: OAuthAuthorizeController;
  let mockHandler: Mocked<Pick<OAuthAuthorizeHandler, 'main'>>;
  let mockSessionService: Mocked<Pick<OAuthHubSessionService, 'findLiveSession'>>;

  // The controller calls only the `redirect(url)` overload; a mock of the overloaded signature
  // does not type-check.
  const makeRes = (): {
    setHeader: Mock<Response['setHeader']>;
    redirect: Mock<(url: string) => void>;
  } => ({
    setHeader: vi.fn(),
    redirect: vi.fn(),
  });

  const makeReq = (cookie?: string): Pick<Request, 'headers' | 'originalUrl'> => ({
    headers: cookie ? { cookie } : {},
    originalUrl: '/api/o-auth/authorize?client_id=app',
  });

  beforeEach(() => {
    mockHandler = { main: vi.fn() };
    mockSessionService = { findLiveSession: vi.fn() };

    controller = new OAuthAuthorizeController(
      mockHandler as unknown as OAuthAuthorizeHandler,
      mockSessionService as unknown as OAuthHubSessionService,
    );
  });

  it('sets Cache-Control: no-store before redirecting to sign-in (no session)', async () => {
    mockSessionService.findLiveSession.mockResolvedValue(null);
    mockHandler.main.mockResolvedValue({
      kind: 'redirect',
      signInUrl: 'http://localhost:4200/sign-in?continue=…',
    });

    const res = makeRes();
    const req = makeReq();

    await controller.main(
      'app',
      'http://localhost:4200/callback',
      'code',
      'state123',
      undefined,
      'challenge',
      'S256',
      undefined,
      req as Request,
      res as unknown as Response,
    );

    expect(res.setHeader).toHaveBeenCalledWith('Cache-Control', 'no-store');
    expect(res.redirect).toHaveBeenCalledWith('http://localhost:4200/sign-in?continue=…');
  });

  it('sets Cache-Control: no-store before redirecting with code (valid session)', async () => {
    mockSessionService.findLiveSession.mockResolvedValue({
      sessionId: 'session-uuid',
      accountId: 'account-uuid',
      createdAt: null,
    });
    mockHandler.main.mockResolvedValue({
      kind: 'code',
      redirectUrl: 'http://localhost:4200/callback?code=abc&state=state123',
    });

    const res = makeRes();
    const req = makeReq('hub_session=valid.jwt.token');

    await controller.main(
      'app',
      'http://localhost:4200/callback',
      'code',
      'state123',
      undefined,
      'challenge',
      'S256',
      undefined,
      req as Request,
      res as unknown as Response,
    );

    expect(res.setHeader).toHaveBeenCalledWith('Cache-Control', 'no-store');
    expect(res.redirect).toHaveBeenCalledWith(
      'http://localhost:4200/callback?code=abc&state=state123',
    );
  });

  it('treats a signature-valid cookie whose session is not live as unauthenticated', async () => {
    // findLiveSession answers null for a revoked, missing or expired row and for a cookie that is
    // not a hub-session token (an access JWT): the handler must then receive no account id.
    mockSessionService.findLiveSession.mockResolvedValue(null);
    mockHandler.main.mockResolvedValue({
      kind: 'redirect',
      signInUrl: 'http://localhost:4200/sign-in?continue=…',
    });

    await controller.main(
      'app',
      'http://localhost:4200/callback',
      'code',
      'state123',
      undefined,
      'challenge',
      'S256',
      undefined,
      makeReq('hub_session=copied.cookie.value') as Request,
      makeRes() as unknown as Response,
    );

    expect(mockSessionService.findLiveSession).toHaveBeenCalledWith('copied.cookie.value');
    expect(mockHandler.main).toHaveBeenCalledWith(expect.objectContaining({ accountId: null }));
  });

  it('passes the account id and creation time of a live session to the handler', async () => {
    const createdAt = new Date('2026-12-02T08:00:00.000Z');
    mockSessionService.findLiveSession.mockResolvedValue({
      sessionId: 'session-uuid',
      accountId: 'account-uuid',
      createdAt,
    });
    mockHandler.main.mockResolvedValue({
      kind: 'code',
      redirectUrl: 'http://localhost:4200/callback?code=abc',
    });

    await controller.main(
      'app',
      'http://localhost:4200/callback',
      'code',
      'state123',
      undefined,
      'challenge',
      'S256',
      undefined,
      makeReq('hub_session=live.cookie.value') as Request,
      makeRes() as unknown as Response,
    );

    expect(mockHandler.main).toHaveBeenCalledWith(
      expect.objectContaining({ accountId: 'account-uuid', sessionCreatedAt: createdAt }),
    );
  });

  it('does not look up a session when there is no cookie', async () => {
    mockHandler.main.mockResolvedValue({ kind: 'redirect', signInUrl: 'http://x/sign-in' });

    await controller.main(
      'app',
      'http://localhost:4200/callback',
      'code',
      'state123',
      undefined,
      'challenge',
      'S256',
      undefined,
      makeReq() as Request,
      makeRes() as unknown as Response,
    );

    expect(mockSessionService.findLiveSession).not.toHaveBeenCalled();
    expect(mockHandler.main).toHaveBeenCalledWith(expect.objectContaining({ accountId: null }));
  });

  it('forwards the resource query parameter to the handler', async () => {
    mockHandler.main.mockResolvedValue({ kind: 'redirect', signInUrl: 'http://x/sign-in' });

    await controller.main(
      'app',
      'http://localhost:4200/callback',
      'code',
      'state123',
      undefined,
      'challenge',
      'S256',
      'https://erp.example/mcp',
      makeReq() as Request,
      makeRes() as unknown as Response,
    );

    expect(mockHandler.main).toHaveBeenCalledWith(
      expect.objectContaining({ resource: 'https://erp.example/mcp' }),
    );
  });
});
