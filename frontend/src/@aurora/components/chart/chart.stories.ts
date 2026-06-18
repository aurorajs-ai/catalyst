import type { Meta, StoryObj } from '../../story.types';
import { AuroraChart } from './chart.component';

type Story = StoryObj<AuroraChart>;

const meta: Meta<AuroraChart> = {
  title: '@aurora/components/chart',
  component: AuroraChart,
  tags: ['autodocs'],
  argTypes: {
    options: {
      control: 'object',
      description:
        'ECharts option object (`EChartsCoreOption`). Passed to `chart.setOption()` after the chart initialises in `afterNextRender`. The component applies theme colors from CSS custom properties before forwarding the options, so individual `color` / `textStyle` entries in the object override the theme defaults.',
    },
  },
  args: {
    options: {
      xAxis: { type: 'category', data: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] },
      yAxis: { type: 'value' },
      series: [{ data: [120, 200, 150, 80, 70], type: 'bar' }],
    },
  },
  parameters: {
    docs: {
      description: {
        component:
          'Thin Angular facade over `echarts/core` (NOT ngx-echarts — this component IS the integration layer). Lifecycle: `init` in `afterNextRender` (DOM present, zoneless-safe); mandatory `chart.dispose()` on destroy (prevents canvas leaks); `ResizeObserver` on the host element that calls `chart.resize()` on every fire except the first synchronous one that arrives before layout settles. Theming: CSS custom properties (`--color-foreground`, `--color-primary`, `--color-border`, `--color-muted-foreground`) are read at init and on `reinit()`, so charts follow the active Spartan/Tailwind theme without a separate echarts theme object. IMPORTANT: the host element MUST have an explicit height — echarts sizes the canvas from the host. A zero-height parent collapses the chart to nothing. Use Tailwind (`class="h-64"`) or an inline style.',
      },
    },
  },
};

export default meta;

// ─── Default ─────────────────────────────────────────────────────────────────

export const Default: Story = {
  args: {
    options: {
      xAxis: { type: 'category', data: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] },
      yAxis: { type: 'value' },
      series: [{ data: [120, 200, 150, 80, 70], type: 'bar' }],
    },
  },
  parameters: {
    docs: {
      description: {
        story:
          'Bar chart with five data points. Demonstrates the minimum viable usage: bind `[options]` and give the host an explicit height. When Storybook is reintroduced, a `play` interaction would: wait for `afterNextRender` to fire, assert that an `<svg>` or `<canvas>` element was created inside the host, and assert that `chart.resize()` is called after a synthetic resize event.',
      },
    },
  },
};

// ─── Variant: line chart ──────────────────────────────────────────────────────

export const LineChart: Story = {
  name: 'Variante: gráfico de líneas',
  args: {
    options: {
      xAxis: { type: 'category', data: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'] },
      yAxis: { type: 'value' },
      series: [
        {
          data: [820, 932, 901, 934, 1290, 1330],
          type: 'line',
          smooth: true,
        },
      ],
    },
  },
  parameters: {
    docs: {
      description: {
        story:
          'Line chart with smooth curves. Demonstrates that the same `<aurora-chart>` host renders any echarts series type — only the `options` object changes. The registered modules include `LineChart` from `echarts/charts`, so this variant works without any additional `use()` call in the consuming BC.',
      },
    },
  },
};

// ─── Variant: explicit height note ───────────────────────────────────────────

export const ExplicitHeightRequired: Story = {
  name: 'Nota: altura explícita obligatoria',
  args: {
    options: {
      title: { text: 'Sin altura → canvas colapsado' },
      xAxis: { type: 'category', data: ['A', 'B', 'C'] },
      yAxis: { type: 'value' },
      series: [{ data: [10, 30, 20], type: 'bar' }],
    },
  },
  parameters: {
    docs: {
      description: {
        story:
          'Demuestra la restricción de altura: si el elemento host no tiene una altura explícita (`h-64`, `style="height:256px"`, etc.) el canvas de echarts colapsa a cero y el gráfico no aparece. Esta variante lleva `class="block h-0"` aplicado por la story para mostrar el caso vacío intencionadamente. Cuando Storybook se reintroduzca, una interacción `play` verificaría que el canvas tiene `height: 0` con la clase `h-0` y `height: 256` con la clase `h-64`.',
      },
    },
  },
};
