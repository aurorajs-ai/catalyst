import type { Meta, StoryObj } from '../../story.types';
import type { Option } from '../types';
import { Select } from './select.component';

type Story = StoryObj<Select>;

const fewOptions: Option[] = [
  { value: 'c1', label: 'Acme Corporation' },
  { value: 'c2', label: 'Globex Industries' },
  { value: 'c3', label: 'Initech Technologies' },
  { value: 'c4', label: 'Umbrella Labs' },
];

const meta: Meta<Select> = {
  title: '@aurora/components/select',
  component: Select,
  tags: ['autodocs'],
  argTypes: {
    value: {
      control: 'text',
      description: 'Currently selected option value (id). `null` means no selection.',
    },
    options: {
      control: 'object',
      description: 'Full preloaded option list. No search and no fetching: every option is listed.',
    },
    inputId: {
      control: 'text',
      description:
        'Id of the trigger button, so a `<label for>` (or the `hlm-field` label) points at it.',
    },
    placeholder: { control: 'text' },
    disabled: { control: 'boolean' },
    showClear: {
      control: 'boolean',
      description:
        'Shows a clear button that sets `value` to `null`. It replaces the chevron while a value is selected. Opt-in: enable it only for a nullable relation whose value the user must be able to unset.',
    },
    valueChange: { action: 'valueChange' },
    touch: {
      action: 'touch',
      description: 'Emits when the options popover closes. Hosts use it to mark the field touched.',
    },
  },
  args: {
    value: null,
    options: fewOptions,
    placeholder: 'Select client...',
    disabled: false,
    showClear: false,
  },
  parameters: {
    aurora: {
      category: 'form',
      when: 'Many-to-one relationship picker for a small catalog (under ~20 options) preloaded by the resolver. Runtime target of the YAML `widget.type: select`. Binds through `[formField]` like the other relationship pickers.',
      whenNot:
        'For 20–500 options use `<au-search-select>` (type-to-filter). For >500 use `<au-async-search-select>` (server-side search). For many-to-many use `<au-multiple-search-select>`.',
    },
  },
};

export default meta;

export const Default: Story = {};

export const WithPreselected: Story = {
  name: 'With preselected value',
  args: {
    value: 'c2',
  },
  parameters: {
    docs: {
      description: {
        story:
          'Component initializes with a value already set (typical edit mode). The trigger shows the label of the matching option.',
      },
    },
  },
};

export const Clearable: Story = {
  name: 'Clearable (nullable relation)',
  args: {
    value: 'c2',
    showClear: true,
  },
  parameters: {
    docs: {
      description: {
        story:
          'With `showClear`, a clear button replaces the chevron while a value is selected. Clicking it emits `valueChange(null)`, so the host form sends `null` for the relation. The button sits outside the trigger (a `<button>` cannot nest in a `<button>`), overlaid on the chevron slot, like `<au-grid-select-element>`.',
      },
    },
  },
};

export const Disabled: Story = {
  args: {
    disabled: true,
    value: 'c2',
    showClear: true,
  },
  parameters: {
    docs: {
      description: {
        story: 'A disabled select never shows the clear button, even with `showClear`.',
      },
    },
  },
};
