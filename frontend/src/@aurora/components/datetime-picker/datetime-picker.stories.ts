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
        'HTML id forwarded to the calendar trigger button so a `<label for="">` can associate with the control. Effectively REQUIRED: the trigger projects no text, so that association is the button\'s only accessible name.',
    },
    disabled: {
      control: 'boolean',
      description:
        'When true, both the calendar trigger and the time input are disabled. The time input is also disabled independently until a date is picked.',
    },
    hideTime: {
      control: 'boolean',
      description:
        'When true, the time input is not rendered. The model is still a full UTC instant: a fresh day is stored as LOCAL midnight, and changing the day keeps the time the stored instant already carries, even though it is not shown.',
    },
  },
  args: {
    value: null,
    inputId: 'expiresAt',
    disabled: false,
    hideTime: false,
  },
  parameters: {
    aurora: {
      category: 'form',
      when: 'Any field that stores a full date-and-time moment. Runtime target of the YAML `type: dateTime` widget. Composes a calendar day picker with an `<input type="time" step="1">` for second-level precision. The MODEL is a UTC ISO string — the shape the server stores — while the EDITING SURFACE is the reader own timezone, because a dateTime is an instant and the server applies no timezone of its own. The trigger spans the full field width, projects no placeholder text (the field `<label>` names the control), and renders the picked day as `DD-MM-YYYY`.',
      whenNot:
        'For date-only fields (`YYYY-MM-DD`) use `<au-date-picker>`, which is UTC end to end and emits a bare day. Do NOT align the two components: a `type: date` is a calendar day with no instant, so converting it to a local frame would move it to the neighbouring day for any reader whose offset crosses midnight.',
    },
  },
};

export default meta;

export const Default: Story = {};

export const WithPreselectedValue: Story = {
  name: 'With preselected value (edit mode)',
  args: {
    value: '2026-06-13T14:30:45Z',
  },
  parameters: {
    docs: {
      description: {
        story:
          'Component initializes with an existing ISO datetime string — the typical edit-mode scenario. Trigger, calendar and time input all show the instant on the READER clock, never the raw ISO and never Spartan default `Fri Jun 13 2026`: a viewer in UTC+2 sees `13-06-2026` and `16:30:45`. Changing only the calendar day keeps the local time; changing the time re-emits the corresponding UTC instant.',
      },
    },
  },
};

export const MidnightEdgeCase: Story = {
  name: 'Midnight UTC (00:00:00) — a different day for some readers',
  args: {
    value: '2026-06-13T00:00:00Z',
  },
  parameters: {
    docs: {
      description: {
        story:
          'Midnight UTC. A viewer in UTC+2 sees `13-06-2026 02:00:00`; one in UTC-3 sees `12-06-2026 21:00:00` — the same instant on each reader clock. Note that picking a fresh day with no time set yields LOCAL midnight, which is a different instant per reader.',
      },
    },
  },
};

export const StradleMidnightUTC: Story = {
  name: 'Straddle-midnight (23:30:00 UTC)',
  args: {
    value: '2026-06-13T23:30:00Z',
    inputId: 'expiresAt',
  },
  parameters: {
    docs: {
      description: {
        story:
          '23:30 UTC is Jun 13 in UTC but already Jun 14 in UTC+2, and the calendar shows the READER day: June 14 for that viewer, June 13 for one at UTC+0. The day and the time shown must always agree with each other, which is exactly why the day is read in the local frame rather than sliced out of the UTC string. Editing the time here can move the day, and that is correct. Contrast `au-date-picker`, which must NEVER do this: a calendar date has no instant to shift.',
      },
    },
  },
};

export const Disabled: Story = {
  args: {
    disabled: true,
    value: '2026-06-13T10:00:00Z',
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

export const DayOnly: Story = {
  name: 'Day only (hideTime) — instant field edited by day',
  args: {
    hideTime: true,
    value: '2026-06-13T14:30:45Z',
  },
  parameters: {
    docs: {
      description: {
        story:
          'For a `type: dateTime` field where the user only cares about the day, e.g. a start moment the server stamps with the real time and an operator may correct by day. Only the calendar trigger renders. The stored time (14:30:45Z here) survives a day change. Do NOT reach for this to edit a `type: date` field: that is `<au-date-picker>`, which has no instant at all.',
      },
    },
  },
};

export const NoDatePickedYet: Story = {
  name: 'No date picked — time input disabled',
  args: {
    value: null,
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
