/**
 * Unit tests for OAuthCreateApplicationHandler — a confidential application must declare a secret.
 *
 * `secret` is nullable at the column level (public clients carry none), so nothing but this
 * handler stops a `CLIENT_SECRET_BASIC` application from being stored with a NULL secret, which
 * could then never authenticate.
 */

vi.mock('bcrypt', () => ({
  hashSync: vi.fn((value: string) => `$2b$10$MOCK-HASH-OF-${value}`),
  compareSync: vi.fn(),
}));

import { OAuthApplicationTokenEndpointAuthMethodEnum } from '@api/graphql.js';
import {
  OAuthCreateApplicationService,
  OAuthFindApplicationByIdService,
} from '@app/o-auth/application/index.js';
import { BadRequestException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';

import { OAuthCreateApplicationHandler } from './o-auth-create-application.handler.js';

const { NONE, CLIENT_SECRET_BASIC } = OAuthApplicationTokenEndpointAuthMethodEnum;

describe('OAuthCreateApplicationHandler — confidential application needs a secret', () => {
  let handler: OAuthCreateApplicationHandler;
  const createService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

  const basePayload = {
    id: 'a0000000-0000-4000-8000-000000000001',
    code: 'portal',
    name: 'Portal',
    isMaster: false,
    clientIds: [],
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        OAuthCreateApplicationHandler,
        { provide: EventEmitter2, useValue: { emit: vi.fn() } },
        { provide: OAuthCreateApplicationService, useValue: createService },
        { provide: OAuthFindApplicationByIdService, useValue: findByIdService },
      ],
    }).compile();
    handler = moduleRef.get(OAuthCreateApplicationHandler);
    createService.main.mockResolvedValue(undefined);
    findByIdService.main.mockResolvedValue({ id: basePayload.id });
  });

  it('rejects CLIENT_SECRET_BASIC without a secret and persists nothing', async () => {
    await expect(
      handler.main(
        { ...basePayload, tokenEndpointAuthMethod: CLIENT_SECRET_BASIC } as any,
        handlerMeta,
      ),
    ).rejects.toThrow(BadRequestException);

    expect(createService.main).not.toHaveBeenCalled();
  });

  it('rejects an omitted method (column default CLIENT_SECRET_BASIC) without a secret', async () => {
    await expect(handler.main({ ...basePayload } as any, handlerMeta)).rejects.toThrow(
      BadRequestException,
    );

    expect(createService.main).not.toHaveBeenCalled();
  });

  it('accepts CLIENT_SECRET_BASIC with a secret', async () => {
    await handler.main(
      {
        ...basePayload,
        tokenEndpointAuthMethod: CLIENT_SECRET_BASIC,
        secret: 'a-strong-secret',
      } as any,
      handlerMeta,
    );

    expect(createService.main).toHaveBeenCalledTimes(1);
  });

  it('accepts a public NONE application without a secret', async () => {
    await handler.main({ ...basePayload, tokenEndpointAuthMethod: NONE } as any, handlerMeta);

    expect(createService.main).toHaveBeenCalledTimes(1);
  });
});
