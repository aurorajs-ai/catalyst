import { OAuthFindAuthorizationCodeByIdService } from '@app/o-auth/authorization-code/application/find/o-auth-find-authorization-code-by-id.service.js';
import { ConflictException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { DrizzleQueryError } from 'drizzle-orm/errors';

import { OAuthDeleteAuthorizationCodeByIdHandler } from './o-auth-delete-authorization-code-by-id.handler.js';
import { OAuthDeleteAuthorizationCodeByIdService } from './o-auth-delete-authorization-code-by-id.service.js';

const handlerMeta = { timezone: 'UTC' } as never;
const ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const authorizationCode = { id: ID, code: 'abc' };

// BR-OAUTH-AUTHCODE-009: o_auth_refresh_token.authorization_code_id is a NO ACTION foreign key.
const foreignKeyViolation = () =>
  new DrizzleQueryError('delete from "o_auth_authorization_code" where ...', [], {
    code: '23503',
  } as unknown as Error);

describe('OAuthDeleteAuthorizationCodeByIdHandler (BR-OAUTH-AUTHCODE-009)', () => {
  const deleteByIdService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  let handler: OAuthDeleteAuthorizationCodeByIdHandler;

  beforeEach(async () => {
    vi.clearAllMocks();
    findByIdService.main.mockResolvedValue(authorizationCode);

    const moduleRef = await Test.createTestingModule({
      providers: [
        OAuthDeleteAuthorizationCodeByIdHandler,
        { provide: EventEmitter2, useValue: { emit: vi.fn() } },
        { provide: OAuthDeleteAuthorizationCodeByIdService, useValue: deleteByIdService },
        { provide: OAuthFindAuthorizationCodeByIdService, useValue: findByIdService },
      ],
    }).compile();

    handler = moduleRef.get(OAuthDeleteAuthorizationCodeByIdHandler);
  });

  it('deletes a code without refresh tokens and returns it', async () => {
    deleteByIdService.main.mockResolvedValue(undefined);

    const result = await handler.main(ID, undefined, handlerMeta);

    expect(deleteByIdService.main).toHaveBeenCalledWith(ID, undefined, handlerMeta);
    expect(result).toMatchObject({ id: ID });
  });

  it('turns a 23503 violation into the translated 409', async () => {
    deleteByIdService.main.mockRejectedValue(foreignKeyViolation());

    const failure = await handler.main(ID, undefined, handlerMeta).catch((e: unknown) => e);

    expect(failure).toBeInstanceOf(ConflictException);
    expect((failure as ConflictException).getResponse()).toMatchObject({
      statusCode: 409,
      translation: 'o-auth.authorization-code.Errors.HasRefreshTokens',
    });
  });

  it('lets any other error through unchanged', async () => {
    const other = new Error('connection lost');
    deleteByIdService.main.mockRejectedValue(other);

    await expect(handler.main(ID, undefined, handlerMeta)).rejects.toBe(other);
  });
});
