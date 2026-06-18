/**
 * @aurora-catalyst-generated
 * @source cliter/dashboard/layout-item.aurora.yaml
 */
import {
  DashboardCreateLayoutItemInput,
  DashboardLayoutItem,
  DashboardUpdateLayoutItemByIdInput,
  DashboardUpdateLayoutItemsInput,
} from '@api/graphql';
import { DashboardLayoutItemModel } from '@app/dashboard/layout-item';
import { AuditingRunner, ICriteria, SequelizeCatalystRepository } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class DashboardSequelizeLayoutItemRepository extends SequelizeCatalystRepository<
  DashboardLayoutItemModel,
  DashboardLayoutItem,
  DashboardCreateLayoutItemInput,
  DashboardUpdateLayoutItemByIdInput,
  DashboardUpdateLayoutItemsInput
> {
  constructor(
    @InjectModel(DashboardLayoutItemModel)
    public readonly repository: typeof DashboardLayoutItemModel,
    public readonly criteria: ICriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
  }
}
