import type { Meta, StoryObj } from '../../story.types';
import { StatusBadge } from './status-badge.component';
import { type StatusColorMap } from './status-badge.types';

type Story = StoryObj<StatusBadge>;

const PRODUCTION_ORDER_STATUS_COLORS: StatusColorMap = {
  PENDING: 'gray',
  PROVISIONED: 'orange',
  CANCELLED: 'red',
  IN_PROGRESS: 'purple',
  ON_HOLD: 'amber',
  DONE: 'blue',
};

const meta: Meta<StatusBadge> = {
  title: '@aurora/components/status-badge',
  component: StatusBadge,
  tags: ['autodocs'],
  argTypes: {
    status: {
      control: { type: 'text' },
      description:
        'The raw enum value, as the API returns it. A value the map does not cover still renders, in the neutral color.',
    },
    colors: {
      control: { type: 'object' },
      description:
        'The policy: every enum value mapped to a color token. Owned by the consuming module, never by `@aurora`.',
    },
    prefix: {
      control: { type: 'text' },
      description:
        'i18n prefix of the enum. The label resolves to `<prefix>.<status>`, and falls back to the raw value when that key does not exist.',
    },
    empty: {
      control: { type: 'text' },
      description: 'Rendered instead of the badge when there is no status.',
    },
  },
  args: {
    status: 'IN_PROGRESS',
    colors: PRODUCTION_ORDER_STATUS_COLORS,
    prefix: 'production-planning.production-order-header.Status',
    empty: '—',
  },
  parameters: {
    aurora: {
      category: 'data-table',
      when: 'Rendering any small closed set of values — status, type, severity — as a colored pill, in a table column (through `StatusBadgeCell`), in a read-only detail, or in a dashboard card.',
      whenNot:
        'Not for an enum that needs no color: `EnumCell` renders the translated label as plain text and costs nothing. Not for a free-form label with an arbitrary color — this component derives both label and color from the value.',
    },
    docs: {
      description: {
        component:
          'The color palette lives in `STATUS_COLOR_CLASSES` as literal Tailwind classes, because the JIT scanner reads source text: a class name built by interpolation is never emitted and the badge renders unstyled. The pill itself is the Spartan `hlmBadge` directive, whose own `bg-primary` is overridden through the class-merge (`twMerge` applies the element classes last).',
      },
    },
  },
};

export default meta;

export const Mapped: Story = {
  name: 'value covered by the map',
  args: {
    status: 'IN_PROGRESS',
  },
  parameters: {
    docs: {
      description: {
        story:
          '`IN_PROGRESS` takes the purple token and the label translated from `production-planning.production-order-header.Status.IN_PROGRESS`.',
      },
    },
  },
};

export const Unmapped: Story = {
  name: 'value the map does not cover',
  args: {
    status: 'SOMETHING_NEW',
  },
  parameters: {
    docs: {
      description: {
        story:
          'A value added to the enum before the map catches up renders neutral gray, with the raw value as label. A new status is never invisible.',
      },
    },
  },
};

export const Empty: Story = {
  name: 'no status',
  args: {
    status: null,
  },
  parameters: {
    docs: {
      description: {
        story: 'A null or empty value renders the `empty` marker instead of a badge.',
      },
    },
  },
};
