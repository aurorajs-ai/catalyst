/**
 * ESM blocker (project memory "Jest + @Auth ESM limitation"): `@aurora/decorators` (the
 * `@Auth(...)` composite the controller uses) pulls in `@aurora/modules` →
 * `AuthenticationModule` → `aurora-hub-consumer.adapter` → `jwks-rsa` (ESM, untransformed by
 * ts-jest). Mocked below BEFORE any import, matching the established pattern
 * (`storage-account-file-manager-rest.e2e-spec.ts`).
 */
vi.mock(
  '@aurora/modules/authentication/infrastructure/strategies/aurora-hub/aurora-hub-consumer.adapter.js',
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

import type { Mock, Mocked } from 'vitest';
import { ProductionPlanningCloseProductionOrderPositionController } from '@api/production-planning/production-order-position/controllers/production-planning-close-production-order-position.controller.js';
import { ProductionPlanningCloseProductionOrderPositionHandler } from '@app/production-planning/production-order-position/application/close/production-planning-close-production-order-position.handler.js';
import { AuthenticationJwtGuard, AuthorizationPermissionsGuard } from '@aurora/modules/index.js';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';

const POSITION_ID = '5d6e2b3a-1f4c-4b8a-9c3e-2a7d8f6b1e0a';

/**
 * @rule BR-PROD-POSITION-005
 *
 * HTTP-layer test for the manual `close` endpoint's guard: closing is only allowed from
 * `ON_HOLD`. The handler's full cascade logic (7 scenarios) is covered by the unit test
 * `production-planning-close-production-order-position.handler.spec.ts`; this suite only
 * verifies the HTTP wiring — a `BadRequestException` thrown by the handler must surface as
 * `400`, and a successful close must surface as `201`.
 *
 * The handler is mocked and the `@Auth(...)` guards are overridden: this avoids dragging the
 * full Aurora shared module (mailer, IAM, etc.), matching the legacy e2e pattern
 * (`production-order-position-event.e2e-spec.ts`, BR-PROD-HEADER-002) ported to catalyst.
 */
describe('POST /production-planning/production-order-position/close', () => {
  let app: INestApplication;
  let handlerMain: Mock;

  beforeAll(async () => {
    handlerMain = vi.fn();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProductionPlanningCloseProductionOrderPositionController],
      providers: [
        {
          provide: ProductionPlanningCloseProductionOrderPositionHandler,
          useValue: { main: handlerMain },
        },
      ],
    })
      // The `@Auth(...)` decorator on the controller wires JWT + permissions guards. We
      // bypass them in this isolated HTTP test: the goal is to verify the
      // BR-PROD-POSITION-005 guard surfaces as 400, not the auth chain.
      .overrideGuard(AuthenticationJwtGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(AuthorizationPermissionsGuard)
      .useValue({ canActivate: () => true })
      .compile();

    app = module.createNestApplication();
    await app.init();
  });

  beforeEach(() => {
    handlerMain.mockReset();
  });

  afterAll(async () => {
    await app.close();
  });

  test('returns 400 when the handler rejects with BadRequestException (not ON_HOLD guard)', async () => {
    const { BadRequestException } = await import('@nestjs/common');
    handlerMain.mockRejectedValue(
      new BadRequestException('Solo se puede cerrar un lote en estado ON_HOLD.'),
    );

    await request(app.getHttpServer())
      .post('/production-planning/production-order-position/close')
      .set('Content-Type', 'application/json')
      .send({ id: POSITION_ID })
      .expect(400);

    expect(handlerMain).toHaveBeenCalledTimes(1);
    expect(handlerMain.mock.calls[0][0]).toBe(POSITION_ID);
  });

  test('returns 201 with true when the handler succeeds', async () => {
    handlerMain.mockResolvedValue(true);

    await request(app.getHttpServer())
      .post('/production-planning/production-order-position/close')
      .set('Content-Type', 'application/json')
      .send({ id: POSITION_ID })
      .expect(201)
      .expect((res) => {
        expect(res.text).toBe('true');
      });
  });
});
