import type { Meta, StoryObj } from '../../story.types';
import { StatusBadgeCell } from './status-badge-cell.component';
import { type StatusColorMap } from './status-badge.types';

type Story = StoryObj<StatusBadgeCell>;

const PRODUCTION_ORDER_STATUS_COLORS: StatusColorMap = {
  PENDING: 'gray',
  PROVISIONED: 'orange',
  CANCELLED: 'red',
  IN_PROGRESS: 'purple',
  ON_HOLD: 'amber',
  DONE: 'blue',
};

const meta: Meta<StatusBadgeCell> = {
  title: '@aurora/components/status-badge-cell',
  component: StatusBadgeCell,
  tags: ['autodocs'],
  argTypes: {
    colors: {
      control: { type: 'object' },
      description: 'Every enum value mapped to a color token. Declared by the column, not here.',
    },
    prefix: {
      control: { type: 'text' },
      description: 'i18n prefix of the enum, e.g. `production-planning.<module>.Status`.',
    },
  },
  args: {
    colors: PRODUCTION_ORDER_STATUS_COLORS,
    prefix: 'production-planning.production-order-header.Status',
  },
  parameters: {
    aurora: {
      category: 'data-table',
      when: 'Rendering an enum column as a colored badge in a data table, wired as `cell: () => flexRenderComponent(StatusBadgeCell, { inputs: { colors, prefix } })`.',
      whenNot:
        'Not outside a table — `StatusBadge` takes the value as an input and works anywhere. Not for an enum that needs no color: `EnumCell` renders the translated label as plain text.',
    },
    docs: {
      description: {
        component:
          'The displayed value comes from `injectFlexRenderContext()`, so no arg can drive it — the stories below describe the value the surrounding column supplies. The context is read through a getter on every change-detection pass, never cached in a `computed()`: the flex-render context exposes `getValue()` as a plain method, so a `computed()` would track nothing and freeze the first value.',
      },
    },
  },
};

export default meta;

export const Mapped: Story = {
  name: 'column value covered by the map',
  parameters: {
    docs: {
      description: {
        story:
          'Column value `IN_PROGRESS` renders the purple badge with the label from `<prefix>.IN_PROGRESS`. The common case.',
      },
    },
  },
};

export const Unmapped: Story = {
  name: 'column value the map does not cover',
  parameters: {
    docs: {
      description: {
        story:
          'A value the backend added before the map caught up renders neutral gray with the raw value as label — a new status is visible, never blank.',
      },
    },
  },
};
