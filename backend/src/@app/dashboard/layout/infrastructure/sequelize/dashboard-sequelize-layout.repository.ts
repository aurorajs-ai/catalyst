/**
 * @aurora-catalyst-generated
 * @source cliter/dashboard/layout.aurora.yaml
 */
import {
  DashboardCreateLayoutInput,
  DashboardLayout,
  DashboardUpdateLayoutByIdInput,
  DashboardUpdateLayoutsInput,
} from '@api/graphql';
import { DashboardLayoutModel } from '@app/dashboard/layout';
import { AuditingRunner, ICriteria, SequelizeCatalystRepository } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class DashboardSequelizeLayoutRepository extends SequelizeCatalystRepository<
  DashboardLayoutModel,
  DashboardLayout,
  DashboardCreateLayoutInput,
  DashboardUpdateLayoutByIdInput,
  DashboardUpdateLayoutsInput
> {
  constructor(
    @InjectModel(DashboardLayoutModel)
    public readonly repository: typeof DashboardLayoutModel,
    public readonly criteria: ICriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
  }
}
