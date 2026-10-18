// TDD RED phase (F3 Drizzle port) — first spec for OAuthClientReaderAdapter.
// Pins the Aurora Query DSL constraint shape (relations.applications, not a
// Sequelize include) and the port's mapping/not-found contract (HR-BRIDGES-002:
// adapter under @bridges/, IIamClientReader port signature unchanged).
import { OAuthFindClientByIdService } from '@app/o-auth/client/index.js';
import { HttpStatus, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { OAuthClientReaderAdapter } from './o-auth-client-reader.adapter.js';

const CLIENT_ID = 'cli-1111-1111-1111-111111111111';

describe('OAuthClientReaderAdapter', () => {
  let adapter: OAuthClientReaderAdapter;
  let findByIdService: { main: Mock };

  beforeEach(async () => {
    findByIdService = {
      main: vi.fn().mockResolvedValue({
        id: CLIENT_ID,
        applications: [{ code: 'aurora' }, { code: null }, { code: 'satellite' }],
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OAuthClientReaderAdapter,
        { provide: OAuthFindClientByIdService, useValue: findByIdService },
      ],
    }).compile();

    adapter = module.get(OAuthClientReaderAdapter);
  });

  it('loads the client with applications via the Aurora Query DSL — relations.applications (not Sequelize include)', async () => {
    await adapter.findByIdWithApplications(CLIENT_ID);

    expect(findByIdService.main).toHaveBeenCalledTimes(1);
    const [id, constraint] = findByIdService.main.mock.calls[0];
    expect(id).toBe(CLIENT_ID);
    expect(constraint).not.toHaveProperty('include');
    expect(constraint.relations).toEqual({ applications: true });
  });

  it('maps to { id, applicationCodes } dropping null/empty codes', async () => {
    const result = await adapter.findByIdWithApplications(CLIENT_ID);

    expect(result).toEqual({ id: CLIENT_ID, applicationCodes: ['aurora', 'satellite'] });
  });

  it('throws NotFoundException with the o-auth translation key when the client is missing', async () => {
    findByIdService.main.mockResolvedValue(null);

    await expect(adapter.findByIdWithApplications('missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('carries statusCode 404 and the translation in the exception body, so GraphQL clients get a translated NOT_FOUND', async () => {
    findByIdService.main.mockResolvedValue(null);

    await expect(adapter.findByIdWithApplications('missing')).rejects.toMatchObject({
      response: {
        statusCode: HttpStatus.NOT_FOUND,
        translation: 'o-auth.error.clientNotFound',
        placeholders: { id: 'missing' },
      },
    });
  });
});
