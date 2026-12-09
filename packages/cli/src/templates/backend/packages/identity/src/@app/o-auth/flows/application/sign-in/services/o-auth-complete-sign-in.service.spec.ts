import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { OAuthHubSessionService } from '../../session/o-auth-hub-session.service.js';
import { OAuthCompleteSignInService } from './o-auth-complete-sign-in.service.js';

const ACCOUNT_ID = 'acc-1111-1111-1111-111111111111';
const EXPIRES_AT = new Date('2030-01-01T08:00:00.000Z');

describe('OAuthCompleteSignInService (session convergence point)', () => {
  let service: OAuthCompleteSignInService;
  let hubSession: { createSession: Mock };

  beforeEach(async () => {
    hubSession = {
      createSession: vi.fn().mockResolvedValue({ sessionId: 'ses-1', expiresAt: EXPIRES_AT }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OAuthCompleteSignInService,
        { provide: OAuthHubSessionService, useValue: hubSession },
      ],
    }).compile();

    service = module.get(OAuthCompleteSignInService);
  });

  it('creates exactly one session for the verified account id', async () => {
    await service.main(ACCOUNT_ID);

    expect(hubSession.createSession).toHaveBeenCalledTimes(1);
    expect(hubSession.createSession).toHaveBeenCalledWith(ACCOUNT_ID);
  });

  it('returns the session id and the expiry stored in the row', async () => {
    const result = await service.main(ACCOUNT_ID);

    expect(result).toEqual({ sessionId: 'ses-1', expiresAt: EXPIRES_AT });
  });

  it('lets a session creation failure propagate: no session means no sign-in', async () => {
    hubSession.createSession.mockRejectedValue(new Error('db down'));

    await expect(service.main(ACCOUNT_ID)).rejects.toThrow('db down');
  });
});
