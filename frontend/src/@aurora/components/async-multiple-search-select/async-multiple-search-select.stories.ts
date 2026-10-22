import type { Meta, StoryObj } from '../../story.types';
import type { Option } from '../types';
import { AsyncMultipleSearchSelect } from './async-multiple-search-select.component';

type Story = StoryObj<AsyncMultipleSearchSelect>;

const fewOptions: Option[] = [
  { value: 't1', label: 'urgent' },
  { value: 't2', label: 'frontend' },
  { value: 't3', label: 'backend' },
];

const longOptions: Option[] = Array.from({ length: 50 }, (_, i) => ({
  value: `o${i + 1}`,
  label: `Option ${String(i + 1).padStart(3, '0')}`,
}));

const meta: Meta<AsyncMultipleSearchSelect> = {
  title: '@aurora/components/async-multiple-search-select',
  component: AsyncMultipleSearchSelect,
  tags: ['autodocs'],
  argTypes: {
    value: { control: 'object' },
    options: { control: 'object' },
    selected: {
      control: 'object',
      description:
        'Labels of ids already in `value` (edit mode: the relation objects through `toOptions`). They may be absent from `options`. An id with no known label renders as the raw id.',
    },
    loading: { control: 'boolean' },
    placeholder: { control: 'text' },
    disabled: { control: 'boolean' },
    emptyMessage: { control: 'text' },
    debounce: { control: { type: 'number', min: 0, step: 100 } },
    valueChange: { action: 'valueChange' },
    searchChange: { action: 'searchChange' },
  },
  args: {
    value: [],
    options: fewOptions,
    selected: [],
    loading: false,
    placeholder: 'Select tags...',
    disabled: false,
    emptyMessage: 'No results',
    debounce: 300,
  },
  parameters: {
    aurora: {
      category: 'form',
      when: 'Many-to-many relationship picker with server-side search over a large catalog (>500 options). Runtime target of YAML `widget.type: async-multiple-search-select`.',
      whenNot:
        'For 20–500 options use `<au-multiple-search-select>` (sync, all preloaded). For single-pick use `<au-async-search-select>`.',
    },
  },
};

export default meta;

export const Default: Story = {};

export const Loading: Story = {
  args: {
    loading: true,
    options: [],
  },
};

export const Empty: Story = {
  args: {
    options: [],
    emptyMessage: 'No results matched your search',
  },
};

export const WithPreselected: Story = {
  args: {
    value: ['t1', 't2'],
    options: fewOptions,
  },
};

export const LongList: Story = {
  args: {
    options: longOptions,
    placeholder: 'Search options...',
  },
};

export const Disabled: Story = {
  args: {
    disabled: true,
    value: ['t1'],
    options: fewOptions,
  },
};

export const SelectedOutsideOptions: Story = {
  args: {
    value: ['p1', 'p2'],
    selected: [
      { value: 'p1', label: 'Read' },
      { value: 'p2', label: 'Write' },
    ],
    options: longOptions.slice(0, 10),
  },
  parameters: {
    docs: {
      description: {
        story:
          'Demonstrates that values selected outside the current options (edit mode, truncated or searched lists) stay listed in the Selected options group and in the trigger; choosing another row keeps them. The options hold a first page of other rows, and a server search that drops the selected ids does not remove them. A future `play` interaction would open the panel, choose "Option 001" and assert that the emitted value is `["p1", "p2", "o1"]`.',
      },
    },
  },
};
