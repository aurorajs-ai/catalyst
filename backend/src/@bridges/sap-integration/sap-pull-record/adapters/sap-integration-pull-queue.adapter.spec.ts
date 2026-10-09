import { SapIntegrationSapPullRecordStatusEnum } from '@api/graphql.js';
import {
  SapIntegrationGetSapPullRecordsService,
  SapIntegrationUpdateSapPullRecordByIdService,
} from '@app/sap-integration/sap-pull-record/index.js';
import { SapIntegrationFindSapPullSourceService } from '@app/sap-integration/sap-pull-source/index.js';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { SapIntegrationPullQueueAdapter } from './sap-integration-pull-queue.adapter.js';

const CODE = 'BusinessPartner';

describe('SapIntegrationPullQueueAdapter', () => {
  let adapter: SapIntegrationPullQueueAdapter;
  let getRecords: { main: Mock };
  let updateRecord: { main: Mock };
  let findSource: { main: Mock };

  beforeEach(async () => {
    getRecords = { main: vi.fn().mockResolvedValue([]) };
    updateRecord = { main: vi.fn().mockResolvedValue(undefined) };
    findSource = { main: vi.fn().mockResolvedValue({ businessObjectCode: CODE, maxAttempts: 3 }) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SapIntegrationPullQueueAdapter,
        { provide: SapIntegrationGetSapPullRecordsService, useValue: getRecords },
        { provide: SapIntegrationUpdateSapPullRecordByIdService, useValue: updateRecord },
        { provide: SapIntegrationFindSapPullSourceService, useValue: findSource },
      ],
    }).compile();

    adapter = module.get(SapIntegrationPullQueueAdapter);
  });

  describe('findProcessable', () => {
    it('reads the pending rows and the retryable failed ones of the business object, oldest first', async () => {
      await adapter.findProcessable(CODE);

      expect(findSource.main).toHaveBeenCalledWith({
        where: { businessObjectCode: { eq: CODE } },
      });
      expect(getRecords.main).toHaveBeenCalledWith({
        where: {
          and: [
            { businessObjectCode: { eq: CODE } },
            {
              or: [
                { status: { eq: SapIntegrationSapPullRecordStatusEnum.PENDING } },
                {
                  and: [
                    { status: { eq: SapIntegrationSapPullRecordStatusEnum.FAILED } },
                    { attempts: { lt: 3 } },
                  ],
                },
              ],
            },
          ],
        },
        order: [{ field: 'rowId', dir: 'asc' }],
      });
    });

    it('reads only the pending rows when the source no longer exists', async () => {
      findSource.main.mockResolvedValue(null);

      await adapter.findProcessable(CODE);

      expect(getRecords.main.mock.calls[0][0].where).toEqual({
        and: [
          { businessObjectCode: { eq: CODE } },
          { status: { eq: SapIntegrationSapPullRecordStatusEnum.PENDING } },
        ],
      });
    });

    it('maps each row to the minimal shape of the port', async () => {
      getRecords.main.mockResolvedValue([
        {
          id: 'r1',
          rowId: 7,
          sapKey: '1000667',
          payload: { BusinessPartner: '1000667' },
          attempts: 1,
          status: 'FAILED',
          businessObjectCode: CODE,
        },
      ]);

      expect(await adapter.findProcessable(CODE)).toEqual([
        { id: 'r1', sapKey: '1000667', payload: { BusinessPartner: '1000667' }, attempts: 1 },
      ]);
    });
  });

  it('marks a row processed with the instant and clears the previous error', async () => {
    await adapter.markProcessed({ id: 'r1', sapKey: 'k', payload: {}, attempts: 2 });

    expect(updateRecord.main).toHaveBeenCalledWith({
      id: 'r1',
      status: SapIntegrationSapPullRecordStatusEnum.PROCESSED,
      errorMessage: null,
      processedAt: expect.any(String),
    });
  });

  it('marks a row failed, counts the attempt and keeps the message', async () => {
    await adapter.markFailed({ id: 'r1', sapKey: 'k', payload: {}, attempts: 2 }, 'boom');

    expect(updateRecord.main).toHaveBeenCalledWith({
      id: 'r1',
      status: SapIntegrationSapPullRecordStatusEnum.FAILED,
      attempts: 3,
      errorMessage: 'boom',
    });
  });
});
