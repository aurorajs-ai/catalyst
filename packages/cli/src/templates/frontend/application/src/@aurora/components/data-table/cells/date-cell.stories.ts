import type { Meta, StoryObj } from '../../../story.types';
import { DateCell } from './date-cell.component';

type Story = StoryObj<DateCell>;

const meta: Meta<DateCell> = {
  title: '@aurora/components/data-table/cells/date-cell',
  component: DateCell,
  tags: ['autodocs'],
  argTypes: {
    withTime: {
      control: 'boolean',
      description:
        'Append the UTC time as `HH:mm`. The codegen sets it from the YAML property type: off for `type: date`, on for `type: dateTime`.',
    },
  },
  args: {
    withTime: false,
  },
  parameters: {
    aurora: {
      category: 'data-table',
      when: 'Rendering an Aurora ISO date scalar inside a data-table column. Runtime target of the `date` and `dateTime` YAML types in a generated `<mod>.columns.ts`, wired as `cell: () => flexRenderComponent(DateCell, { inputs: { withTime: true } })`. Reads its value from the TanStack `CellContext`, not from an input, and formats it as `DD-MM-YYYY` in the UTC frame so a value shown in the table matches the same value opened in the form.',
      whenNot:
        'Not for `type: timestamp` — that value is an epoch NUMBER, not an ISO string, so it cannot be parsed here; it keeps the generic raw cell. Not for a form field: `<au-date-picker>` / `<au-datetime-picker>` own the editable surface. Not for formatting a date outside a table — call `formatIsoDate()` from `@aurora/lib` directly instead of instantiating a cell.',
    },
    docs: {
      description: {
        component:
          'The displayed value comes from `injectFlexRenderContext()`, so it cannot be driven by an arg — the stories below describe the value the surrounding column supplies and the text this cell renders for it. Value access uses a getter (`get display()`), never a `computed()`: the flexRender context exposes `getValue()` as a plain method, so a `computed()` would track nothing, cache forever, and the cell would never re-render.',
      },
    },
  },
};

export default meta;

export const DateOnly: Story = {
  name: 'type: date (withTime off)',
  args: {
    withTime: false,
  },
  parameters: {
    docs: {
      description: {
        story:
          'Column value `2026-08-18` (a bare `YYYY-MM-DD`, what Aurora `type: date` stores) renders as `18-08-2026`. This is the default and the common case.',
      },
    },
  },
};

export const TimestampWithTime: Story = {
  name: 'type: dateTime (withTime on)',
  args: {
    withTime: true,
  },
  parameters: {
    docs: {
      description: {
        story:
          'Column value `2026-08-18T14:23:45Z` renders as `18-08-2026 14:23`. Seconds are dropped on purpose: they add noise to a column without adding information a reader acts on. The time is the UTC one, matching `au-datetime-picker`.',
      },
    },
  },
};

export const OffsetNormalisedToUtc: Story = {
  name: 'Offset-bearing value normalised to UTC',
  args: {
    withTime: true,
  },
  parameters: {
    docs: {
      description: {
        story:
          'Column value `2026-08-18T14:23:00+05:00` renders as `18-08-2026 09:23`, not `14:23`. The whole Aurora date stack is UTC, so the cell converts rather than echoing the local wall clock of whoever wrote the row.',
      },
    },
  },
};

export const AbsentValue: Story = {
  name: 'Absent value (null / undefined / empty)',
  parameters: {
    docs: {
      description: {
        story:
          'A `null`, `undefined`, or empty column value renders an empty cell — no dash, no placeholder, matching how the generic raw cell handled an absent value before.',
      },
    },
  },
};

export const UnparseableValue: Story = {
  name: 'Unparseable value is echoed, not hidden',
  parameters: {
    docs: {
      description: {
        story:
          'A value the `Date` constructor rejects is rendered verbatim (`not-a-date`) instead of blanking the cell. Blanking would hide a data problem and make it look like an empty column; echoing keeps the bad row visible and diagnosable.',
      },
    },
  },
};

export const ExportIsUnaffected: Story = {
  name: 'The CSV export still shows the raw ISO value',
  parameters: {
    docs: {
      description: {
        story:
          'This cell is display-only. `TableExport` builds the CSV from `Row.getValue()` — the raw accessor value — never from the rendered cell, so an exported date stays `2026-08-18`. Sorting and filtering are likewise server-side against the stored value, so this cell cannot affect them either. Closing the export gap means teaching `TableExport` about column formatters, which is a separate change.',
      },
    },
  },
};
