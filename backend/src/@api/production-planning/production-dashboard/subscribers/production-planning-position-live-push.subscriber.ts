import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { ProductionPlanningProductionDashboardGateway } from '../gateways/production-planning-production-dashboard.gateway.js';

/**
 * Wires the live push for the `production-dashboard` gateway to every domain event that can
 * change what a connected operator sees (D1): position created/updated/deleted, the pivot
 * `account-production-order-position` created/deleted (single and bulk share the same topic),
 * and header updated/deleted. Every handler delegates to the SAME
 * `gateway.refreshConnectedAccounts()` — a parameterless refresh of every account with an open
 * socket — so the subscriber never inspects the event payload nor resolves which accounts an
 * event concerns: the live-positions query re-run for each connected account IS the answer to
 * that question. Adding a future trigger event is one more `@OnEvent` line.
 *
 * The refresh is awaited, so a rejection propagates out of the `@OnEvent` handler instead of
 * floating.
 */
@Injectable()
export class ProductionPlanningPositionLivePushSubscriber {
  constructor(private readonly gateway: ProductionPlanningProductionDashboardGateway) {}

  @OnEvent('productionPlanning.productionOrderPosition.created')
  async onPositionCreated(): Promise<void> {
    await this.gateway.refreshConnectedAccounts();
  }

  @OnEvent('productionPlanning.productionOrderPosition.updated')
  async onPositionUpdated(): Promise<void> {
    await this.gateway.refreshConnectedAccounts();
  }

  @OnEvent('productionPlanning.productionOrderPosition.deleted')
  async onPositionDeleted(): Promise<void> {
    await this.gateway.refreshConnectedAccounts();
  }

  @OnEvent('productionPlanning.accountProductionOrderPosition.created')
  async onAccountProductionOrderPositionCreated(): Promise<void> {
    await this.gateway.refreshConnectedAccounts();
  }

  @OnEvent('productionPlanning.accountProductionOrderPosition.deleted')
  async onAccountProductionOrderPositionDeleted(): Promise<void> {
    await this.gateway.refreshConnectedAccounts();
  }

  @OnEvent('productionPlanning.productionOrderHeader.updated')
  async onProductionOrderHeaderUpdated(): Promise<void> {
    await this.gateway.refreshConnectedAccounts();
  }

  @OnEvent('productionPlanning.productionOrderHeader.deleted')
  async onProductionOrderHeaderDeleted(): Promise<void> {
    await this.gateway.refreshConnectedAccounts();
  }
}
