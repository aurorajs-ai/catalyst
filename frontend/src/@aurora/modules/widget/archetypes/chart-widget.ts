import type { Type } from '@angular/core';
import type { AuroraWidgetDef, AuroraWidgetLink, AuroraWidgetSpan } from '../aurora-widget-def';
import type { WidgetCategory } from '../widget-category';
import type { WidgetDataSource } from '../widget-data-source';
import type { ChartSeries, ChartType } from './chart-widget.component';

// Re-export types so consumers can reach them via @aurora without pulling the component.
export type { ChartSeries, ChartType } from './chart-widget.component';

// ─── ChartWidgetConfig ────────────────────────────────────────────────────────

interface ChartWidgetConfig {
  chartType: ChartType;
  source: WidgetDataSource<ChartSeries[]>;
  xAxisData?: string[];
  options?: import('echarts/core').EChartsCoreOption;
}

// ─── defineChartWidget ────────────────────────────────────────────────────────

/** Default span for chart widgets: medium-large tile. */
const CHART_DEFAULT_SPAN: AuroraWidgetSpan = {
  minCols: 3,
  maxCols: 6,
  minRows: 3,
  maxRows: 6,
  defaultCols: 4,
  defaultRows: 3,
};

export interface DefineChartWidgetConfig extends ChartWidgetConfig {
  id: string;
  translation: string;
  iconUrl: string;
  description?: string;
  permission?: string | string[];
  category?: WidgetCategory;
  span?: AuroraWidgetSpan;
  link?: AuroraWidgetLink;
}

/**
 * Factory that converts a typed `DefineChartWidgetConfig` into an
 * `AuroraWidgetDef`. The archetype config fields are placed in `inputs`
 * for forwarding via `[ngComponentOutletInputs]`.
 */
export function defineChartWidget(config: DefineChartWidgetConfig): AuroraWidgetDef {
  const { id, translation, iconUrl, description, permission, category, span, link } = config;
  const { chartType, source, xAxisData, options } = config;

  return {
    id,
    translation,
    iconUrl,
    description,
    permission,
    category,
    link,
    span: span ?? CHART_DEFAULT_SPAN,
    inputs: {
      chartType,
      source,
      ...(xAxisData !== undefined && { xAxisData }),
      ...(options !== undefined && { options }),
    },
    component: (): Promise<Type<unknown>> =>
      import('./chart-widget.component').then((m) => m.ChartWidgetComponent as Type<unknown>),
  };
}
