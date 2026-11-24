/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/tenant.module.yaml
 */
import { IamTenant } from '@api/graphql.js';
import { iamAssertManagedRecordWritable, iamStripWindowingKeys } from '@app/iam/shared/index.js';
import { IamDeleteTenantByIdService } from '@app/iam/tenant/application/delete/iam-delete-tenant-by-id.service.js';
import { IamFindTenantByIdService } from '@app/iam/tenant/application/find/iam-find-tenant-by-id.service.js';
import { IamTenantFieldSchema } from '@app/iam/tenant/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamDeleteTenantByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: IamDeleteTenantByIdService,
    private readonly findByIdService: IamFindTenantByIdService,
  ) {}

  /**
   * @rule BR-IAM-TENANT-002 — a record managed by another module refuses this delete with a 409.
   */
  @EmitEvent('iam.tenant.deleted')
  @Format(IamTenantFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamTenant> {
    // The guard's own lookup must never let a client-supplied `constraint.aggregation` (or
    // limit/offset/order) route this find to the core engine's aggregate-only SELECT — that
    // row carries no `managedBy`, which would let iamAssertManagedRecordWritable below treat a
    // managed record as unmanaged (T-201 CRITICAL). `where`/`relations` stay — they are the
    // caller's legitimate scope.
    const tenant = await this.findByIdService.main(
      id,
      iamStripWindowingKeys(constraint),
      handlerMeta,
    );

    if (!tenant) {
      throw new NotFoundException(`IamTenant with id: ${id}, not found`);
    }

    // A record managed by another module (T-201) refuses this write with a 409.
    iamAssertManagedRecordWritable(tenant, handlerMeta);

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return tenant;
  }
}
