import { ProductionPlanningGetProductionOrderPositionsService } from '@app/production-planning/production-order-position';
import { QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { ProductionPlanningProductionDashboardGateway } from '../gateways/production-planning-production-dashboard.gateway';

interface ProductionOrderPositionDomainEvent {
  // Three shapes reach this subscriber on the SAME topic: `@EmitEvent`'s default shape carries
  // the full formatted entity (standard create/update of a SINGLE position); the hand-written
  // `close`/`finish-production`/cascade flows emit the bare position id instead (manual emit —
  // neither operation returns the position entity itself); and the BULK `create-positions`
  // handler emits `returnInputPayload: true`, which puts the raw ARRAY of create-input objects
  // (one per created position) on `payload` — see `EmitEvent`'s `payloadIndex`/`returnInputPayload`
  // semantics. The subscriber re-resolves `accounts` fresh from the repository regardless of
  // which shape arrived, so it never trusts stale/partial data from the event payload itself
  // (D7); the array shape additionally triggers one push per id.
  payload: { id: string } | string | { id: string }[];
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
    await this.pushForEvent(event);
  }

  @OnEvent('productionPlanning.productionOrderPosition.updated')
  async onPositionUpdated(event: ProductionOrderPositionDomainEvent): Promise<void> {
    await this.pushForEvent(event);
  }

  private async pushForEvent(event: ProductionOrderPositionDomainEvent): Promise<void> {
    const positionIds = this.extractPositionIds(event.payload);

    for (const positionId of positionIds) {
      await this.pushForPosition(positionId);
    }
  }

  /**
   * Normalizes the three payload shapes documented on `ProductionOrderPositionDomainEvent` into
   * a flat list of position ids. The bulk `create-positions` handler's ARRAY payload yields ONE
   * id per created position, so the caller pushes once per id.
   */
  private extractPositionIds(payload: ProductionOrderPositionDomainEvent['payload']): string[] {
    if (Array.isArray(payload)) {
      return payload.map((entry) => entry?.id).filter((id): id is string => Boolean(id));
    }

    const positionId = typeof payload === 'string' ? payload : payload?.id;
    return positionId ? [positionId] : [];
  }

  private async pushForPosition(positionId: string): Promise<void> {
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
