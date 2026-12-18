import { ReportingCreateReportCategoryInput } from '@api/graphql.js';
import { ReportingDrizzleReportCategoryRepository } from '@app/reporting/report-category/index.js';
import { Test } from '@nestjs/testing';

import { ReportingSeedReportCategoriesService } from './reporting-seed-report-categories.service.js';

describe('ReportingSeedReportCategoriesService', () => {
  let service: ReportingSeedReportCategoriesService;
  const repository = { insert: vi.fn() };

  const categories: ReportingCreateReportCategoryInput[] = [
    { id: 'uuid-1', name: 'Ventas', color: '#f97316' },
    { id: 'uuid-2', name: 'System', color: '#71717a' },
  ];

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ReportingSeedReportCategoriesService,
        { provide: ReportingDrizzleReportCategoryRepository, useValue: repository },
      ],
    }).compile();

    service = moduleRef.get(ReportingSeedReportCategoriesService);
  });

  it('forwards the categories and wraps the name-unique conflictTarget as insertOptions', async () => {
    await service.seedAll(categories);

    expect(repository.insert).toHaveBeenCalledWith(categories, {
      insertOptions: { conflictTarget: ['name'], conflictUpdateFields: [] },
    });
  });

  // Load-bearing: report-category is an operator-editable CRUD entity (`reportCategory.update`
  // permission exists), NOT a code-owned `isSystem` row. Seeding a category MUST be INSERT-ONLY
  // — it must never overwrite an operator's color edit on reboot. The policy is now OWNED by the
  // SERVICE (there is no `options` parameter a caller could misuse). The Drizzle engine treats an
  // OMITTED `conflictUpdateFields` as "update every column" (`ON CONFLICT ... DO UPDATE`); only an
  // EMPTY list yields an empty SET and therefore `DO NOTHING`. This test fails if the service ever
  // drops the empty list or puts a column in it.
  it('the service passes an empty conflictUpdateFields (DO NOTHING, never DO UPDATE)', async () => {
    await service.seedAll(categories);

    const [, forwardedCall] = repository.insert.mock.calls[0];
    expect(forwardedCall.insertOptions.conflictUpdateFields).toEqual([]);
  });
});
