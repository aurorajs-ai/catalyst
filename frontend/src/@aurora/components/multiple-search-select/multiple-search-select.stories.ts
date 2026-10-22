import type { Meta, StoryObj } from '../../story.types';
import type { Option } from '../types';
import {
  MultipleSearchSelect,
  type MultipleSearchSelectOption,
} from './multiple-search-select.component';

type Story = StoryObj<MultipleSearchSelect>;

const tagOptions: Option[] = [
  { value: 't1', label: 'urgent' },
  { value: 't2', label: 'frontend' },
  { value: 't3', label: 'backend' },
  { value: 't4', label: 'design' },
  { value: 't5', label: 'documentation' },
  { value: 't6', label: 'bug' },
  { value: 't7', label: 'enhancement' },
  { value: 't8', label: 'wontfix' },
];

const meta: Meta<MultipleSearchSelect> = {
  title: '@aurora/components/multiple-search-select',
  component: MultipleSearchSelect,
  tags: ['autodocs'],
  argTypes: {
    value: {
      control: 'object',
      description: 'Array of selected option ids. Empty array means no selection.',
    },
    options: {
      control: 'object',
      description:
        'Full preloaded option list. Filtering is client-side. An option may declare an optional `group`: when any does, the list renders one labelled section per group.',
    },
    selected: {
      control: 'object',
      description:
        'Labels of ids already in `value` (edit mode: the relation objects through `toOptions`). They may be absent from `options`. An id with no known label renders as the raw id.',
    },
    placeholder: { control: 'text' },
    disabled: { control: 'boolean' },
    emptyMessage: { control: 'text' },
    valueChange: { action: 'valueChange' },
  },
  args: {
    value: [],
    options: tagOptions,
    selected: [],
    placeholder: 'Select tags...',
    disabled: false,
    emptyMessage: 'No results',
  },
  parameters: {
    aurora: {
      category: 'form',
      when: 'Many-to-many relationship picker for medium-sized catalogs (20–500 options). Runtime target of YAML `widget.type: multiple-search-select`. All options preloaded.',
      whenNot:
        'For <20 options use `<hlm-select-multiple>`. For >500 options use `<au-async-multiple-search-select>`. For single-pick use `<au-search-select>`.',
    },
  },
};

export default meta;

export const Default: Story = {};

export const WithPreselected: Story = {
  args: { value: ['t2', 't4'] },
};

export const Empty: Story = {
  args: {
    options: [],
    emptyMessage: 'No tags available',
  },
};

export const Disabled: Story = {
  args: {
    disabled: true,
    value: ['t1', 't3'],
  },
};

export const SelectedOutsideOptions: Story = {
  args: {
    value: ['t98', 't99'],
    selected: [
      { value: 't98', label: 'legacy' },
      { value: 't99', label: 'archived' },
    ],
    options: tagOptions,
  },
  parameters: {
    docs: {
      description: {
        story:
          'Demonstrates that values selected outside the current options (edit mode, truncated or searched lists) stay listed in the Selected options group and in the trigger; choosing another row keeps them. A future `play` interaction would open the panel, choose "urgent" and assert that the emitted value is `["t98", "t99", "t1"]`.',
      },
    },
  },
};

const groupedOptions: MultipleSearchSelectOption[] = [
  { value: 'vat21', label: 'VAT 21%', group: 'VAT' },
  { value: 'irpf15', label: 'IRPF 15%', group: 'Withholdings' },
  { value: 'vat10', label: 'VAT 10%', group: 'VAT' },
  { value: 'irpf7', label: 'IRPF 7%', group: 'Withholdings' },
];

export const Grouped: Story = {
  args: { options: groupedOptions, placeholder: 'Select taxes...' },
  parameters: {
    docs: {
      description: {
        story:
          'Options declaring `group` render under one header per group, in order of first appearance; options without a group come first, without header. Filtering hides a group whose options are all filtered out. Selection and the emitted ids do not depend on the groups.',
      },
    },
  },
};
