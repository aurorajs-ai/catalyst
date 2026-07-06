/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/peer-group.aurora.yaml
 */
import {
  GapFinderCreatePeerGroupInput,
  GapFinderPeerGroup,
  GapFinderUpdatePeerGroupByIdInput,
  GapFinderUpdatePeerGroupsInput,
} from '@api/graphql';
import { gapFinderPeerGroupTable } from '@app/gap-finder/peer-group';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDrizzlePeerGroupRepository extends DrizzleCatalystRepository<
  typeof gapFinderPeerGroupTable.$inferSelect,
  GapFinderPeerGroup,
  GapFinderCreatePeerGroupInput,
  GapFinderUpdatePeerGroupByIdInput,
  GapFinderUpdatePeerGroupsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = gapFinderPeerGroupTable;
    this.queryKey = 'gapFinderPeerGroup';
    this.aggregateName = 'GapFinderPeerGroup';
  }
}
