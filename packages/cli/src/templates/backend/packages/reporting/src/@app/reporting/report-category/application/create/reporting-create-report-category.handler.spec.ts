import { BadRequestException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';

import {
  ReportingCreateReportCategoryService,
  ReportingFindReportCategoryByIdService,
} from '@app/reporting/report-category/index.js';

import { ReportingCreateReportCategoryHandler } from './reporting-create-report-category.handler.js';

/**
 * Unit tests for ReportingCreateReportCategoryHandler.
 *
 * TDD RED → GREEN for BR-REPORT-CATEGORY-001 enforcement.
 *
 * The handler calls reportingAssertValidColor() before persisting; these tests
 * drive that validation. The @ApplySchema decorator also fires in TestingModule
 * (see catalyst-backend-testing skill) but it does NOT enforce pattern — that's
 * the root cause driving this handler-body validation.
 *
 * SYNTHESIZED — no prior test existed for this handler.
 */
describe('ReportingCreateReportCategoryHandler — color validation (BR-REPORT-CATEGORY-001)', () => {
  let handler: ReportingCreateReportCategoryHandler;

  const createService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const eventEmitter = { emit: vi.fn() };

  const handlerMeta = {
    timezone: 'UTC',
    repositoryOptions: { auditing: null },
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        ReportingCreateReportCategoryHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: ReportingCreateReportCategoryService, useValue: createService },
        { provide: ReportingFindReportCategoryByIdService, useValue: findByIdService },
      ],
    }).compile();

    handler = moduleRef.get(ReportingCreateReportCategoryHandler);
  });

  // ──────────────────────────────────────────────────────────────────────
  // Valid colors — handler must persist and return
  // @Sanitize requires a real UUID for type:'id' fields — use RFC 4122 v4.
  // ──────────────────────────────────────────────────────────────────────
  it('accepts a valid hex color (#f97316) and delegates to createService', async () => {
    const id = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
    const payload = { id, name: 'Finance', color: '#f97316' };
    const hydrated = { id, name: 'Finance', color: '#f97316' };

    findByIdService.main.mockResolvedValue(hydrated);

    const result = await handler.main(payload, handlerMeta as any);

    expect(createService.main).toHaveBeenCalledWith(payload, handlerMeta);
    expect(result).toEqual(hydrated);
  });

  // ──────────────────────────────────────────────────────────────────────
  // Invalid colors — must throw BadRequestException BEFORE createService.
  // @Sanitize fires BEFORE main() body — for the rejection cases, the body
  // must throw before createService is called. Use a real UUID so @Sanitize
  // on `id` does not throw first and mask the color validation.
  // ──────────────────────────────────────────────────────────────────────
  const invalidColors = [
    ['red', 'named color'],
    ['#GGG', 'invalid hex chars'],
    ['#12345678', 'too long (9 chars)'],
    ['#12345', 'too short (6 chars)'],
  ];

  test.each(invalidColors)(
    'rejects invalid color "%s" (%s) with BadRequestException before persistence',
    async (color, _desc) => {
      const payload = { id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479', name: 'Finance', color };

      await expect(handler.main(payload, handlerMeta as any)).rejects.toThrow(BadRequestException);

      // Critical: createService must NOT be called — the check is pre-persistence
      expect(createService.main).not.toHaveBeenCalled();
    },
  );
});
