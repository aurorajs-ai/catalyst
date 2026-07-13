import { ProductionPlanningGetProductionOrderPositionsService } from '@app/production-planning/production-order-position';
import { QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { ProductionPlanningProductionDashboardGateway } from '../gateways/production-planning-production-dashboard.gateway';

interface ProductionOrderPositionDomainEvent {
  // `@EmitEvent`'s default shape carries the full formatted entity (create/standard update);
  // the hand-written `close`/`finish-production` flows emit the bare position id instead
  // (`returnInputPayload`/manual emit — neither operation returns the position entity itself).
  // The subscriber re-resolves `accounts` fresh from the repository regardless of which shape
  // arrived, so it never trusts stale/partial data from the event payload itself (D7).
  payload: { id: string } | string;
  meta: Record<string, unknown>;
}

/**
 * Wires the REAL live push for the `production-dashboard` gateway (D7 — fixes the legacy bug
 * where `notifyPositionChange` was never invoked from any event-handler). Subscribes to the
 * `production-order-position` domain events already emitted by the generated create/update
 * handlers (`@EmitEvent`) plus the hand-written `close`/`finish-production` flows, resolves the
 * position's CURRENT `accounts` (never the event payload's own shape — kept decoupled from the
 * domain, per D7), and re-emits `positions:refresh` to every affected operator's room.
 */
@Injectable()
export class ProductionPlanningPositionLivePushSubscriber {
  constructor(
    private readonly getPositionsService: ProductionPlanningGetProductionOrderPositionsService,
    private readonly gateway: ProductionPlanningProductionDashboardGateway,
  ) {}

  @OnEvent('productionPlanning.productionOrderPosition.created')
  async onPositionCreated(event: ProductionOrderPositionDomainEvent): Promise<void> {
    await this.pushForPosition(event);
  }

  @OnEvent('productionPlanning.productionOrderPosition.updated')
  async onPositionUpdated(event: ProductionOrderPositionDomainEvent): Promise<void> {
    await this.pushForPosition(event);
  }

  private async pushForPosition(event: ProductionOrderPositionDomainEvent): Promise<void> {
    const positionId = typeof event.payload === 'string' ? event.payload : event.payload.id;
    if (!positionId) return;

    const [position] = await this.getPositionsService.main({
      where: { id: { eq: positionId } },
      relations: { accounts: true },
    } satisfies QueryStatement);

    const accountIds = (position?.accounts ?? [])
      .map((account) => account?.id)
      .filter((id): id is string => Boolean(id));

    if (accountIds.length === 0) return;

    await this.gateway.notifyPositionChange(accountIds);
  }
}
