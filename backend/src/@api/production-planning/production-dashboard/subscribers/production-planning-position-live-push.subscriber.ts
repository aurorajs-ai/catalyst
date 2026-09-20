import { ProductionPlanningGetProductionOrderPositionsService } from '@app/production-planning/production-order-position/index.js';
import { QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { ProductionPlanningProductionDashboardGateway } from '../gateways/production-planning-production-dashboard.gateway.js';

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
  private readonly logger = new Logger(ProductionPlanningPositionLivePushSubscriber.name);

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

  /**
   * Resolves the accounts affected by every position id in the event and pushes ONCE with the
   * DEDUPLICATED union: N positions assigned to the same operator produce a single
   * `positions:refresh` for that operator's room, not N identical ones (the refresh payload is
   * the account's WHOLE live-positions array, so one push already covers every position).
   *
   * Account resolution is isolated PER ID (try/catch + log + continue): one position id whose
   * re-query fails must not silence the push for the remaining ids of a bulk payload. The final
   * `notifyPositionChange` call IS awaited, so a push failure still propagates to the `@OnEvent`
   * wrapper.
   */
  private async pushForEvent(event: ProductionOrderPositionDomainEvent): Promise<void> {
    const positionIds = this.extractPositionIds(event.payload);

    const accountIds = new Set<string>();

    for (const positionId of positionIds) {
      try {
        for (const accountId of await this.resolveAccountIds(positionId)) {
          accountIds.add(accountId);
        }
      } catch (error) {
        this.logger.error(
          `[pushForEvent] failed to resolve affected accounts for position ${positionId}`,
          error instanceof Error ? error.stack : String(error),
        );
      }
    }

    if (accountIds.size === 0) return;

    await this.gateway.notifyPositionChange([...accountIds]);
  }

  /**
   * Normalizes the three payload shapes documented on `ProductionOrderPositionDomainEvent` into
   * a flat list of position ids. The bulk `create-positions` handler's ARRAY payload yields ONE
   * id per created position.
   */
  private extractPositionIds(payload: ProductionOrderPositionDomainEvent['payload']): string[] {
    if (Array.isArray(payload)) {
      return payload.map((entry) => entry?.id).filter((id): id is string => Boolean(id));
    }

    const positionId = typeof payload === 'string' ? payload : payload?.id;
    return positionId ? [positionId] : [];
  }

  private async resolveAccountIds(positionId: string): Promise<string[]> {
    const [position] = await this.getPositionsService.main({
      where: { id: { eq: positionId } },
      relations: { accounts: true },
    } satisfies QueryStatement);

    return (position?.accounts ?? [])
      .map((account) => account?.id)
      .filter((id): id is string => Boolean(id));
  }
}
