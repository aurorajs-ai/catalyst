import type { Meta, StoryObj } from '../../story.types';
import { DateTimePicker } from './datetime-picker.component';

type Story = StoryObj<DateTimePicker>;

const meta: Meta<DateTimePicker> = {
  title: '@aurora/components/datetime-picker',
  component: DateTimePicker,
  tags: ['autodocs'],
  argTypes: {
    value: {
      control: 'text',
      description:
        'Full ISO 8601 datetime string `YYYY-MM-DDTHH:mm:ssZ` (UTC). `null` means no selection. This is the model output consumed by Signal Forms via `[formField]`.',
    },
    inputId: {
      control: 'text',
      description:
        'HTML id forwarded to the calendar trigger button so a `<label for="">` can associate with the control.',
    },
    triggerLabel: {
      control: 'text',
      description:
        'Text rendered inside the calendar trigger button. Should already be translated by the host (e.g. `t("SelectDate")`).',
    },
    disabled: {
      control: 'boolean',
      description:
        'When true, both the calendar trigger and the time input are disabled. The time input is also disabled independently until a date is picked.',
    },
  },
  args: {
    value: null,
    inputId: 'expiresAt',
    triggerLabel: 'Select date',
    disabled: false,
  },
  parameters: {
    aurora: {
      category: 'form',
      when: 'Any field that stores a full date-and-time moment (ISO `YYYY-MM-DDTHH:mm:ssZ`). Runtime target of the YAML `type: dateTime` widget. Composes a calendar date picker with a `<input type="time" step="1">` for second-level precision, both anchored to the UTC frame.',
      whenNot:
        'For date-only fields (`YYYY-MM-DD`) use `<au-date-picker>` — it emits a bare date string without a time suffix and is lighter. Do not use `<au-datetime-picker>` when seconds are irrelevant or the field type is `date`.',
    },
  },
};

export default meta;

export const Default: Story = {};

export const WithPreselectedValue: Story = {
  name: 'With preselected value (edit mode)',
  args: {
    value: '2026-06-13T14:30:45Z',
    triggerLabel: 'Select date',
  },
  parameters: {
    docs: {
      description: {
        story:
          'Component initializes with an existing ISO datetime string — the typical edit-mode scenario. The calendar shows June 13 and the time input shows 14:30:45. A future `play` interaction would verify that changing only the calendar day keeps the 14:30:45 suffix, and that changing the time input emits the updated full ISO string.',
      },
    },
  },
};

export const MidnightEdgeCase: Story = {
  name: 'Midnight UTC (00:00:00)',
  args: {
    value: '2026-06-13T00:00:00Z',
    triggerLabel: 'Select date',
  },
  parameters: {
    docs: {
      description: {
        story:
          'Midnight UTC — the default time when a user first picks a date without having set a time. Validates that the time input displays 00:00:00 and that the UTC adapter does not off-by-one the calendar day for machines running behind UTC (e.g. UTC-3).',
      },
    },
  },
};

export const StradleMidnightUTC: Story = {
  name: 'Straddle-midnight UTC (23:30:00)',
  args: {
    value: '2026-06-13T23:30:00Z',
    inputId: 'expiresAt',
    triggerLabel: 'Select date',
  },
  parameters: {
    docs: {
      description: {
        story:
          '23:30 UTC is Jun 13 in UTC but Jun 14 in UTC+2. The UTC date adapter ensures the calendar always shows June 13, not June 14. This variant is the canonical regression guard for local-timezone drift.',
      },
    },
  },
};

export const Disabled: Story = {
  args: {
    disabled: true,
    value: '2026-06-13T10:00:00Z',
    triggerLabel: 'Select date',
  },
  parameters: {
    docs: {
      description: {
        story:
          'Both the calendar trigger and the time input are inert. The existing value is still displayed so the user can read it. A future `play` interaction would assert that clicking the trigger does not open the calendar and the time input is non-interactive.',
      },
    },
  },
};

export const NoDatePickedYet: Story = {
  name: 'No date picked — time input disabled',
  args: {
    value: null,
    triggerLabel: 'Select date',
    disabled: false,
  },
  parameters: {
    docs: {
      description: {
        story:
          'Initial state: no date selected. The time input is disabled (`[disabled]="true"`) because the time portion has no meaning without a date. Once the user picks a date from the calendar, the time input becomes enabled and defaults to 00:00:00.',
      },
    },
  },
};
