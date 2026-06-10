// TDD — GREEN phase for OAuthApplicationProvisionerAdapter
//
// NOTE: The o-auth module pulls in @aurorajs.dev/core-back which contains ESM
// modules that ts-jest cannot transform (the Jest+@Auth ESM limitation documented
// in project memory). We use jest.mock (hoisted) to replace those modules with
// lightweight stubs before any real import loads. TypeScript still sees the names
// from those import statements, but ts-jest evaluates the mocked factory first.

// — jest.mock calls must come before imports (hoisted by Babel/ts-jest) ————
jest.mock('@api/graphql', () => ({
  OAuthClientGrantTypeEnum: { AUTHORIZATION_CODE: 'AUTHORIZATION_CODE' },
}));
jest.mock('@app/o-auth/application', () => ({
  OAuthCreateApplicationHandler: class OAuthCreateApplicationHandler {},
  OAuthFindApplicationByIdService: class OAuthFindApplicationByIdService {},
}));
jest.mock('@app/o-auth/client', () => ({
  OAuthCreateClientHandler: class OAuthCreateClientHandler {},
}));
jest.mock('@app/o-auth/application-client', () => ({
  OAuthCreateApplicationClientService: class OAuthCreateApplicationClientService {},
}));
jest.mock('./generate-application-secret');

// — imports (load after jest.mock hoisting resolves to stubs) ——————————————
import { Test } from '@nestjs/testing';
import { OAuthClientGrantTypeEnum } from '@api/graphql';
import { OAuthCreateApplicationHandler } from '@app/o-auth/application';
import { OAuthCreateClientHandler } from '@app/o-auth/client';
import { OAuthCreateApplicationClientService } from '@app/o-auth/application-client';
import { OAuthApplicationProvisionerAdapter } from './o-auth-application-provisioner.adapter';
import { generateApplicationSecret } from './generate-application-secret';

describe('OAuthApplicationProvisionerAdapter', () => {
  let adapter: OAuthApplicationProvisionerAdapter;

  const mockCreateApplicationHandler = {
    main: jest.fn(),
  };
  const mockCreateClientHandler = {
    main: jest.fn(),
  };
  const mockCreateApplicationClientService = {
    main: jest.fn(),
  };

  const FIXED_SECRET = 'test-secret-hex-32chars-xxxxxxxxxxxx';
  const FIXED_APP_ID = 'aaaaaaaa-0000-4000-8000-aaaaaaaaaaaa';
  const FIXED_CLIENT_ID = 'bbbbbbbb-0000-4000-8000-bbbbbbbbbbbb';

  beforeEach(async () => {
    jest.clearAllMocks();
    (generateApplicationSecret as jest.Mock).mockReturnValue(FIXED_SECRET);

    mockCreateApplicationHandler.main.mockImplementation(async (payload: any) => ({
      id: payload.id,
      code: payload.code,
      name: payload.name,
      secret: payload.secret,
      isMaster: payload.isMaster,
    }));

    mockCreateClientHandler.main.mockImplementation(async (payload: any) => ({
      id: payload.id,
      grantType: payload.grantType,
    }));

    mockCreateApplicationClientService.main.mockResolvedValue(undefined);

    const moduleRef = await Test.createTestingModule({
      providers: [
        OAuthApplicationProvisionerAdapter,
        {
          provide: OAuthCreateApplicationHandler,
          useValue: mockCreateApplicationHandler,
        },
        {
          provide: OAuthCreateClientHandler,
          useValue: mockCreateClientHandler,
        },
        {
          provide: OAuthCreateApplicationClientService,
          useValue: mockCreateApplicationClientService,
        },
      ],
    }).compile();

    adapter = moduleRef.get(OAuthApplicationProvisionerAdapter);
  });

  it('should call OAuthCreateApplicationHandler with the generated secret and correct payload', async () => {
    const result = await adapter.provision(
      {
        applicationId: FIXED_APP_ID,
        clientId: FIXED_CLIENT_ID,
        code: 'myapp',
        name: 'My App',
        redirectUri: 'https://myapp.example.com/callback',
      },
      {},
    );

    expect(mockCreateApplicationHandler.main).toHaveBeenCalledWith(
      expect.objectContaining({
        id: FIXED_APP_ID,
        code: 'myapp',
        name: 'My App',
        secret: FIXED_SECRET,
        isMaster: false,
      }),
      expect.objectContaining({ repositoryOptions: expect.objectContaining({}) }),
    );
    expect(result.secret).toBe(FIXED_SECRET);
  });

  it('should call OAuthCreateClientHandler with AUTHORIZATION_CODE grant, empty scopeOptions, and redirectUri', async () => {
    await adapter.provision(
      {
        applicationId: FIXED_APP_ID,
        clientId: FIXED_CLIENT_ID,
        code: 'myapp',
        name: 'My App',
        redirectUri: 'https://myapp.example.com/callback',
      },
      {},
    );

    expect(mockCreateClientHandler.main).toHaveBeenCalledWith(
      expect.objectContaining({
        id: FIXED_CLIENT_ID,
        grantType: OAuthClientGrantTypeEnum.AUTHORIZATION_CODE,
        redirect: 'https://myapp.example.com/callback',
        scopeOptions: [],
        isMaster: false,
        isActive: true,
      }),
      expect.anything(),
    );
  });

  it('should call OAuthCreateApplicationClientService with the pivot linking app and client', async () => {
    await adapter.provision(
      {
        applicationId: FIXED_APP_ID,
        clientId: FIXED_CLIENT_ID,
        code: 'myapp',
        name: 'My App',
        redirectUri: 'https://myapp.example.com/callback',
      },
      {},
    );

    expect(mockCreateApplicationClientService.main).toHaveBeenCalledWith(
      { applicationId: FIXED_APP_ID, clientId: FIXED_CLIENT_ID },
      expect.anything(),
    );
  });

  it('should thread the SAME transaction through all three calls', async () => {
    const transaction = Symbol('transaction') as any;
    const repositoryOptions = { transaction };

    await adapter.provision(
      {
        applicationId: FIXED_APP_ID,
        clientId: FIXED_CLIENT_ID,
        code: 'myapp',
        name: 'My App',
        redirectUri: 'https://myapp.example.com/callback',
      },
      repositoryOptions,
    );

    expect(mockCreateApplicationHandler.main).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        repositoryOptions: expect.objectContaining({ transaction }),
      }),
    );
    expect(mockCreateClientHandler.main).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        repositoryOptions: expect.objectContaining({ transaction }),
      }),
    );
    expect(mockCreateApplicationClientService.main).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        repositoryOptions: expect.objectContaining({ transaction }),
      }),
    );
  });

  it('should return the bundle with applicationId, code, secret, and redirectUri', async () => {
    const result = await adapter.provision(
      {
        applicationId: FIXED_APP_ID,
        clientId: FIXED_CLIENT_ID,
        code: 'myapp',
        name: 'My App',
        redirectUri: 'https://myapp.example.com/callback',
      },
      {},
    );

    expect(result).toEqual({
      applicationId: FIXED_APP_ID,
      code: 'myapp',
      secret: FIXED_SECRET,
      redirectUri: 'https://myapp.example.com/callback',
    });
  });

  it('should call the three handlers in order (application → client → pivot)', async () => {
    const callOrder: string[] = [];
    mockCreateApplicationHandler.main.mockImplementation(async (payload: any) => {
      callOrder.push('application');
      return { id: payload.id, code: payload.code, name: payload.name, secret: payload.secret };
    });
    mockCreateClientHandler.main.mockImplementation(async (payload: any) => {
      callOrder.push('client');
      return { id: payload.id };
    });
    mockCreateApplicationClientService.main.mockImplementation(async () => {
      callOrder.push('pivot');
    });

    await adapter.provision(
      {
        applicationId: FIXED_APP_ID,
        clientId: FIXED_CLIENT_ID,
        code: 'myapp',
        name: 'My App',
        redirectUri: 'https://myapp.example.com/callback',
      },
      {},
    );

    expect(callOrder).toEqual(['application', 'client', 'pivot']);
  });
});
