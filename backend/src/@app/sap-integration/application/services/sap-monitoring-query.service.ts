import {
  SapIntegrationSapEventLog,
  SapIntegrationSapEventLogStatusEnum,
  SapIntegrationSapSyncState,
} from '@api/graphql';
import { SapIntegrationPaginateSapEventLogsService } from '@app/sap-integration/sap-event-log';
import { SapIntegrationPaginateSapSyncStatesService } from '@app/sap-integration/sap-sync-state';
import { Operator, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

export interface EventLogsFilterOptions {
  status?: SapIntegrationSapEventLogStatusEnum;
  type?: string;
  connectionId?: string;
  timeFrom?: string;
  timeTo?: string;
}

export interface SyncStatesFilterOptions {
  connectionId?: string;
  entityType?: string;
}

/**
 * Query/filter service for the SAP Integration monitoring dashboard.
 *
 * Builds typed QueryStatements and delegates to the generated paginate
 * services — no new GraphQL query is needed because the generated
 * paginateSapEventLogs / paginateSapSyncStates queries already accept
 * a QueryStatement and support all spec-required filters (status, type,
 * time range, connectionId, entityType) via the Operator enum.
 *
 * Decision: YAGNI — reuse generated paginate rather than adding a custom
 * resolver. The frontend monitoring dashboard calls the existing
 * sapIntegrationPaginateSapEventLogs / sapIntegrationPaginateSapSyncStates
 * queries directly. This service encapsulates QueryStatement construction
 * for programmatic callers inside the backend (tests, future schedulers).
 */
@Injectable()
export class SapMonitoringQueryService {
  constructor(
    private readonly paginateEventLogs: SapIntegrationPaginateSapEventLogsService,
    private readonly paginateSyncStates: SapIntegrationPaginateSapSyncStatesService,
  ) {}

  /**
   * Returns a paginated EventLog result filtered by the provided criteria.
   * All filters are optional and additive (AND semantics).
   */
  async eventLogsFilter(
    options: EventLogsFilterOptions,
  ): Promise<Pagination<SapIntegrationSapEventLog>> {
    const where = this.buildEventLogWhere(options);
    const queryStatement: QueryStatement = where ? { where } : {};
    return this.paginateEventLogs.main(queryStatement);
  }

  /**
   * Returns a paginated SyncState result filtered by connectionId and/or entityType.
   */
  async syncStates(
    options: SyncStatesFilterOptions,
  ): Promise<Pagination<SapIntegrationSapSyncState>> {
    const where = this.buildSyncStateWhere(options);
    const queryStatement: QueryStatement = where ? { where } : {};
    return this.paginateSyncStates.main(queryStatement);
  }

  // ── private helpers ──────────────────────────────────────────────────────────

  private buildEventLogWhere(options: EventLogsFilterOptions): Record<string, unknown> | undefined {
    const { status, type, connectionId, timeFrom, timeTo } = options;
    const where: Record<string, unknown> = {};

    if (status !== undefined) {
      where['status'] = { [Operator.eq]: status };
    }

    if (type !== undefined) {
      where['type'] = { [Operator.eq]: type };
    }

    if (connectionId !== undefined) {
      where['connectionId'] = { [Operator.eq]: connectionId };
    }

    if (timeFrom !== undefined || timeTo !== undefined) {
      const timeClause: Record<string, string> = {};
      if (timeFrom !== undefined) timeClause[Operator.gte] = timeFrom;
      if (timeTo !== undefined) timeClause[Operator.lte] = timeTo;
      where['time'] = timeClause;
    }

    return Object.keys(where).length > 0 ? where : undefined;
  }

  private buildSyncStateWhere(
    options: SyncStatesFilterOptions,
  ): Record<string, unknown> | undefined {
    const { connectionId, entityType } = options;
    const where: Record<string, unknown> = {};

    if (connectionId !== undefined) {
      where['connectionId'] = { [Operator.eq]: connectionId };
    }

    if (entityType !== undefined) {
      where['entityType'] = { [Operator.eq]: entityType };
    }

    return Object.keys(where).length > 0 ? where : undefined;
  }
}
