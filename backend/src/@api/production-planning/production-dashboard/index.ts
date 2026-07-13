// Hand-written protocol-flow (no *.aurora.yaml) — barrel-and-spread convention (HR-FLOWS-001).
// The generated `production-planning.module.ts` imports this barrel and spreads
// `ProductionPlanningProductionDashboardGateways` + `ProductionPlanningProductionDashboardSubscribers`
// into its own `providers:` array. No dedicated `<flow>.module.ts`, no entry in `app.module.ts`.
export { ProductionPlanningProductionDashboardGateway } from './gateways/production-planning-production-dashboard.gateway';
export { ProductionPlanningPositionLivePushSubscriber } from './subscribers/production-planning-position-live-push.subscriber';

import { ProductionPlanningProductionDashboardGateway } from './gateways/production-planning-production-dashboard.gateway';
import { ProductionPlanningPositionLivePushSubscriber } from './subscribers/production-planning-position-live-push.subscriber';

export const ProductionPlanningProductionDashboardGateways = [
  ProductionPlanningProductionDashboardGateway,
];

export const ProductionPlanningProductionDashboardSubscribers = [
  ProductionPlanningPositionLivePushSubscriber,
];
