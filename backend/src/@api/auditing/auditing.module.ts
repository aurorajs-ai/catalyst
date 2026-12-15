/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing
 */
import { boundedContexts, permissions } from '@app/auditing/auditing.seed.js';
import { AuditingHandlers, AuditingRepositories, AuditingServices } from '@app/auditing/index.js';
import { SharedModule } from '@aurora/shared.module.js';
import { BoundedContextDeclaration } from '@aurorajs.dev/core-back';
import { Module } from '@nestjs/common';
import {
  AuditingDataChangeApiControllers,
  AuditingDataChangeApiResolvers,
} from './data-change/index.js';

@Module({
  imports: [SharedModule],
  controllers: [...AuditingDataChangeApiControllers],
  providers: [
    {
      provide: BoundedContextDeclaration,
      useValue: new BoundedContextDeclaration(boundedContexts, permissions),
    },
    ...AuditingHandlers,
    ...AuditingServices,
    ...AuditingRepositories,
    ...AuditingDataChangeApiResolvers,
  ],
})
export class AuditingModule {}
