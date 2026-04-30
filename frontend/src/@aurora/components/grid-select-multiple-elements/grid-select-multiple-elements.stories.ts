import type { Meta, StoryObj } from '../../story.types';
import type { DataTableColumnDef } from '../data-table/types';
import { GridSelectMultipleElementsComponent } from './grid-select-multiple-elements.component';

interface Role {
  id: string;
  name: string;
  scope: string;
}

// biome-ignore lint/suspicious/noExplicitAny: Story type must be concrete to be rendered by CSF tooling
type Story = StoryObj<GridSelectMultipleElementsComponent<any>>;

const roles: Role[] = [
  { id: 'r1', name: 'Administrator', scope: 'Global' },
  { id: 'r2', name: 'Editor', scope: 'Workspace' },
  { id: 'r3', name: 'Viewer', scope: 'Workspace' },
  { id: 'r4', name: 'Billing Manager', scope: 'Workspace' },
  { id: 'r5', name: 'Guest', scope: 'Workspace' },
];

const columns: DataTableColumnDef<Role>[] = [
  { id: 'name', header: 'Name', accessorKey: 'name', size: 240 },
  { id: 'scope', header: 'Scope', accessorKey: 'scope', size: 180 },
];

const meta: Meta<GridSelectMultipleElementsComponent<Role>> = {
  title: '@aurora/components/grid-select-multiple-elements',
  component: GridSelectMultipleElementsComponent<Role>,
  tags: ['autodocs'],
  argTypes: {
    value: {
      control: 'object',
      description:
        'Array of committed entity ids. On dialog open, rows whose `id` is in this array are pre-checked. The component does NOT mutate this array while the dialog is open — Apply emits the new array, Cancel discards the intermediate selection.',
    },
    options: {
      control: 'object',
      description:
        'All selectable entities. Cliter many-to-many pivots today are simple-FK-only, so the host typically loads the full list from `useGraphqlGet` up front. For large catalogs, the host can paginate via `searchChange`.',
    },
    columns: {
      control: 'object',
      description:
        '`DataTableColumnDef<T>[]` describing the columns to render AFTER the internal selection column. The component prepends a `selection` column with a head/row checkbox; the consumer does not need to provide it.',
    },
    placeholder: {
      control: 'text',
      description:
        'Trigger label text. Also used as dialog title when `dialogTitle` is empty. The badge with the committed count is appended automatically when `value.length > 0`.',
    },
    dialogTitle: {
      control: 'text',
      description: 'Title of the dialog header. Defaults to `placeholder` when empty.',
    },
    loading: {
      control: 'boolean',
      description: 'Renders a spinner inside the table body while options are being fetched.',
    },
    disabled: {
      control: 'boolean',
      description: 'Disables the trigger button.',
    },
    searchPlaceholder: {
      control: 'text',
      description: 'Placeholder shown inside the internal `au-table-search` input.',
    },
    emptyMessage: {
      control: 'text',
      description: 'Text shown when `options` is empty and not loading.',
    },
    applyLabel: {
      control: 'text',
      description: 'Label of the confirmation button in the dialog footer.',
    },
    cancelLabel: {
      control: 'text',
      description: 'Label of the discard button in the dialog footer.',
    },
    valueChange: {
      action: 'valueChange',
      description:
        'Emits the new array of selected ids when the user clicks Apply. Cancel does NOT emit. The emit order reflects `options` order, not the order the user clicked.',
    },
    searchChange: {
      action: 'searchChange',
      description:
        'Emits the debounced search string from the internal `au-table-search`. Host filters `options` server-side (or client-side) in response.',
    },
  },
  args: {
    value: [],
    options: roles,
    columns,
    placeholder: 'Select roles',
    dialogTitle: 'Assign roles',
    loading: false,
    disabled: false,
    searchPlaceholder: 'Filter roles...',
    emptyMessage: 'No roles found',
    applyLabel: 'Apply',
    cancelLabel: 'Cancel',
  },
  parameters: {
    aurora: {
      category: 'form',
      when: 'Many-to-many relationship picker for simple pivots (pivot has only the two FKs, no extra columns). Runtime target of the YAML `webComponent.type: grid-select-multiple-elements`. Shows a modal table with checkbox selection and Apply/Cancel footer.',
      whenNot:
        'For many-to-one (single-pick) use `GridSelectElementComponent` or `AsyncSearchSelectComponent`. For one-to-many with CRUD of child entities, use `GridElementsManagerComponent`. For many-to-many pivots with extra columns (hypothetical — not used in cliter today), a future extension to this component or a new component.',
    },
  },
};

export default meta;

export const Default: Story = {};

export const WithPreselection: Story = {
  name: 'With preselected rows',
  args: {
    value: ['r1', 'r3'],
  },
  parameters: {
    docs: {
      description: {
        story:
          'The trigger shows a badge with the committed count (2). Opening the dialog pre-checks rows `r1` and `r3` (derived from `value` via an effect that runs on every dialog `open` transition). The badge updates only after Apply — intermediate ticks inside the dialog do not affect it.',
      },
    },
  },
};

export const Loading: Story = {
  args: {
    loading: true,
    options: [],
  },
  parameters: {
    docs: {
      description: {
        story:
          'Loading state while options are being fetched. The trigger stays interactive; the dialog body shows a spinner instead of rows.',
      },
    },
  },
};

export const Empty: Story = {
  args: {
    options: [],
    emptyMessage: 'No roles available',
  },
  parameters: {
    docs: {
      description: {
        story: 'Empty state when the catalog has no entries or the search returns no matches.',
      },
    },
  },
};

export const Disabled: Story = {
  args: {
    disabled: true,
    value: ['r1'],
  },
  parameters: {
    docs: {
      description: {
        story:
          'Disabled trigger blocks the dialog from opening. The badge keeps rendering the committed count — disabled is a state of the control, not a reset.',
      },
    },
  },
};

export const TranslatedLabels: Story = {
  name: 'Translated labels (Transloco)',
  args: {
    placeholder: 'Seleccionar roles',
    dialogTitle: 'Asignar roles',
    searchPlaceholder: 'Filtrar roles...',
    emptyMessage: 'No se encontraron roles',
    applyLabel: 'Aplicar',
    cancelLabel: 'Cancelar',
    value: ['r2', 'r5'],
  },
  parameters: {
    docs: {
      description: {
        story:
          'All user-facing strings are inputs — the host passes already-translated values (e.g. via the `transloco` pipe or directive). The component does not import Transloco.',
      },
    },
  },
};
