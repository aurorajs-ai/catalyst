/**
 * e2e smoke — gap-finder study-pipeline GraphQL auth chain (add-gap-finder-study-pipeline,
 * task 5.3). Mirrors `test/acceptance/storage-account/storage-account-file-manager-graphql.e2e-spec.ts`
 * (the repo's GraphQL e2e precedent, itself modeled on `engine.e2e-spec.ts`'s minimal-module +
 * real-guard-chain pattern): a minimal `GraphQLModule` wiring `AuthenticationModule` (REAL guard
 * chain, `LocalProviderAdapter` overridden to a deterministic HS256 secret) plus the THREE REAL
 * resolvers (`GapFinderLaunchStudyResolver`, `GapFinderValidateTickerResolver`,
 * `GapFinderPeersPreviewResolver`) behind their REAL `@Auth(...)` decorators. The composite
 * `LaunchStudyHandler` is mocked — its business logic is already proven by
 * `launch-study.handler.spec.ts` (task 2.1-4.1); this suite only exercises the NEW permissions
 * (`gapFinder.pipeline.create` / `gapFinder.pipeline.access`).
 *
 * Schema note: `pipeline.graphql` references `GapFinderStudyRunOriginEnum` and
 * `GapFinderStudyVerdictEnum` (declared in `study-run.graphql`/`study.graphql`). Loading those
 * full aggregate schemas here would cascade into their relation types (company, etc.) for no
 * benefit — this minimal module instead redeclares just the two enums inline (same "test double
 * of the wire contract" spirit as storage-account's `TestUploadScalar`).
 */

// Mock ESM-importing module BEFORE imports (jwks-rsa ESM blocker — project memory).
jest.mock(
  '@aurora/modules/authentication/infrastructure/strategies/aurora-hub/aurora-hub-consumer.adapter',
  () => ({
    AuroraHubConsumerAdapter: class AuroraHubConsumerAdapterMock {
      getPassportOptions() {
        return { jwtFromRequest: () => null, secretOrKey: 'mock' };
      }
      validate(): Promise<Record<string, never>> {
        return Promise.resolve({});
      }
    },
  }),
);

import {
  GapFinderLaunchStudyResolver,
  GapFinderPeersPreviewResolver,
  GapFinderValidateTickerResolver,
} from '@api/gap-finder/pipeline';
import { LaunchStudyHandler } from '@app/gap-finder/pipeline';
import { AuthenticationModule } from '@aurora/modules/authentication/authentication.module';
import { ACCOUNT_LOADER } from '@aurora/modules/authentication/domain/ports';
import { LocalProviderAdapter } from '@aurora/modules/authentication/infrastructure/strategies/local-provider/local-provider.adapter';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { CacheModule } from '@nestjs/cache-manager';
import { INestApplication, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { GraphQLModule } from '@nestjs/graphql';
import { JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { Test } from '@nestjs/testing';
import { join } from 'node:path';
import { ExtractJwt } from 'passport-jwt';
import request from 'supertest';
import { App } from 'supertest/types';

const TEST_JWT_SECRET = 'gap-finder-pipeline-e2e-secret';

/** Test-double redeclaration of the two enums `pipeline.graphql` references (see file header). */
const ENUM_TYPE_DEFS = `
  enum GapFinderStudyRunOriginEnum { MANUAL IDEA SPECIAL_SITUATION REQUARTERLY }
  enum GapFinderStudyVerdictEnum { HIGHLY_OVERVALUED OVERVALUED FAIRLY_VALUED UNDERVALUED HIGHLY_UNDERVALUED }
`;

const launchStudyHandlerMock = {
  main: jest.fn(),
  validateTicker: jest.fn(),
  peersPreview: jest.fn(),
};

/** Account WITHOUT any gapFinder.pipeline.* permission — drives the 403 branch. */
const accountWithoutPermission = {
  id: 'e2e-account-no-pipeline-perms',
  dPermissions: { all: ['gapFinder.company.get'] },
};

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    CacheModule.register({ isGlobal: true }),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    AuthenticationModule,
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      context: ({ req }: { req: unknown }) => ({ req }),
      typePaths: [
        join(__dirname, '../../../src/@aurora/modules/graphql/core.graphql'),
        join(__dirname, '../../../src/@api/gap-finder/pipeline/graphql/gap-finder-pipeline.graphql'),
      ],
      typeDefs: ENUM_TYPE_DEFS,
    }),
  ],
  providers: [
    { provide: LaunchStudyHandler, useValue: launchStudyHandlerMock },
    GapFinderLaunchStudyResolver,
    GapFinderValidateTickerResolver,
    GapFinderPeersPreviewResolver,
  ],
})
class PipelineGraphQLTestModule {}

describe('gap-finder study-pipeline GraphQL auth (e2e)', () => {
  let app: INestApplication<App>;
  let tokenWithoutPermission: string;

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    const moduleRef = await Test.createTestingModule({
      imports: [PipelineGraphQLTestModule],
    })
      .overrideProvider(ACCOUNT_LOADER)
      .useValue({ loadById: jest.fn() })
      .overrideProvider(LocalProviderAdapter)
      .useValue({
        getPassportOptions: () => ({
          jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
          passReqToCallback: true,
          secretOrKey: TEST_JWT_SECRET,
        }),
        validate: () => Promise.resolve(accountWithoutPermission),
      })
      .compile();

    app = moduleRef.createNestApplication();
    await app.init();

    tokenWithoutPermission = new JwtService({ secret: TEST_JWT_SECRET }).sign({
      sub: accountWithoutPermission.id,
    });
  });

  afterAll(async () => {
    delete process.env.OAUTH_STRATEGY;
    await app.close();
  });

  const launchMutation = `
    mutation Launch($payload: GapFinderLaunchStudyInput!) {
      gapFinderLaunchStudy(payload: $payload) { runId status }
    }
  `;
  const validateQuery = `
    query Validate($ticker: GraphQLString!) {
      gapFinderValidateTicker(ticker: $ticker) { valid }
    }
  `;
  const peersQuery = `
    query Peers($ticker: GraphQLString!) {
      gapFinderPeersPreview(ticker: $ticker) { peers { ticker } }
    }
  `;

  it('gapFinderLaunchStudy without a token is rejected (401)', async () => {
    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .send({
        query: launchMutation,
        variables: { payload: { ticker: 'AAPL', origin: 'MANUAL' } },
      })
      .expect(200); // GraphQL always answers 200; the failure surfaces in `errors`.

    expect(res.body.errors).toBeDefined();
    expect(launchStudyHandlerMock.main).not.toHaveBeenCalled();
  });

  it('gapFinderLaunchStudy with a token but WITHOUT gapFinder.pipeline.create is rejected (Forbidden)', async () => {
    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${tokenWithoutPermission}`)
      .set('Content-Type', 'application/json')
      .send({
        query: launchMutation,
        variables: { payload: { ticker: 'AAPL', origin: 'MANUAL' } },
      })
      .expect(200);

    expect(res.body.errors).toBeDefined();
    expect(res.body.errors[0].message).toContain('Forbidden');
    expect(launchStudyHandlerMock.main).not.toHaveBeenCalled();
  });

  it('gapFinderValidateTicker without a token is rejected (401)', async () => {
    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .send({ query: validateQuery, variables: { ticker: 'AAPL' } })
      .expect(200);

    expect(res.body.errors).toBeDefined();
    expect(launchStudyHandlerMock.validateTicker).not.toHaveBeenCalled();
  });

  it('gapFinderValidateTicker with a token but WITHOUT gapFinder.pipeline.access is rejected (Forbidden)', async () => {
    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${tokenWithoutPermission}`)
      .set('Content-Type', 'application/json')
      .send({ query: validateQuery, variables: { ticker: 'AAPL' } })
      .expect(200);

    expect(res.body.errors).toBeDefined();
    expect(res.body.errors[0].message).toContain('Forbidden');
  });

  it('gapFinderPeersPreview without a token is rejected (401)', async () => {
    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .send({ query: peersQuery, variables: { ticker: 'AAPL' } })
      .expect(200);

    expect(res.body.errors).toBeDefined();
    expect(launchStudyHandlerMock.peersPreview).not.toHaveBeenCalled();
  });
});
