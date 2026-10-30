import type { EnvironmentProviders } from '@angular/core';
import { iamWidgetProviders } from './domains/admin/apps/iam/widgets/iam.widgets';
import { oAuthWidgetProviders } from './domains/admin/apps/o-auth/widgets/o-auth.widgets';
import { queueManagerWidgetProviders } from './domains/admin/apps/queue-manager/widgets/queue-manager.widgets';
import { reportingWidgetProviders } from './domains/admin/apps/reporting/widgets/reporting.widgets';

/**
 * Composition-root aggregator of every bounded context's Aurora widget providers.
 *
 * Widgets are a FRAMEWORK primitive — the registry token and `AuroraWidgetDef` contract live in
 * `@aurora`, and any surface that honours the contract can host them, not just the dashboard page.
 * Hence this aggregator is named for the framework (`aurora-widget`), deliberately NOT coupled to
 * the dashboard feature.
 *
 * Each BC that publishes widgets exports a `<bc>.widgets.ts` with a `provideWidget(...)` array;
 * spread them ALL here. `aurora.provider.ts` then registers the whole set with a single
 * `...auroraWidgetProviders`, so adding a BC's widgets touches only THIS file and the composition
 * root stays stable.
 *
 * Why here (and not inside a BC or in `@aurora`): aggregating across BCs is a composition concern,
 * and only the composition-root layer may import every BC. Putting it inside one BC would couple
 * that BC to the others; putting it in `@aurora` would invert the framework→app dependency
 * (HR-PORTS-001). The cross-BC fan-in belongs at the app root, alongside `aurora.provider.ts`.
 */
export const auroraWidgetProviders: EnvironmentProviders[] = [
  ...iamWidgetProviders,
  ...oAuthWidgetProviders,
  ...queueManagerWidgetProviders,
  ...reportingWidgetProviders,
];
