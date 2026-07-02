import { ReportingCreateReportCategoryInput } from '@api/graphql';
import { ReportingSequelizeReportCategoryRepository } from '@app/reporting/report-category';
import { Test } from '@nestjs/testing';

import { ReportingSeedReportCategoriesService } from './reporting-seed-report-categories.service';

describe('ReportingSeedReportCategoriesService', () => {
  let service: ReportingSeedReportCategoriesService;
  const repository = { insert: jest.fn() };

  const categories: ReportingCreateReportCategoryInput[] = [
    { id: 'uuid-1', name: 'Ventas', color: '#f97316' },
    { id: 'uuid-2', name: 'System', color: '#71717a' },
  ];

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ReportingSeedReportCategoriesService,
        { provide: ReportingSequelizeReportCategoryRepository, useValue: repository },
      ],
    }).compile();

    service = moduleRef.get(ReportingSeedReportCategoriesService);
  });

  it('forwards the categories and wraps ignoreDuplicates as insertOptions', async () => {
    await service.seedAll(categories);

    expect(repository.insert).toHaveBeenCalledWith(categories, {
      insertOptions: { ignoreDuplicates: true },
    });
  });

  // Load-bearing: report-category is an operator-editable CRUD entity (`reportCategory.update`
  // permission exists), NOT a code-owned `isSystem` row. Seeding a category MUST be INSERT-ONLY
  // — it must never overwrite an operator's color edit on reboot. The policy is now OWNED by the
  // SERVICE (there is no `options` parameter a caller could misuse): this test fails if the
  // service's own implementation is ever changed to construct `updateOnDuplicate` instead of
  // (or in addition to) `ignoreDuplicates: true`.
  it('the service itself always constructs ignoreDuplicates:true and never updateOnDuplicate', async () => {
    await service.seedAll(categories);

    const [, forwardedCall] = repository.insert.mock.calls[0];
    expect(forwardedCall.insertOptions).toEqual({ ignoreDuplicates: true });
    expect(forwardedCall.insertOptions.updateOnDuplicate).toBeUndefined();
  });
});
