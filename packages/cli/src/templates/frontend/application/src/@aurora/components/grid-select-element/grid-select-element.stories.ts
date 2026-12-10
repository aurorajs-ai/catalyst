import type { Meta, StoryObj } from '../../story.types';
import type { DataTableColumnDef, DataTableData, ServerTableState } from '../data-table/types';
import { GridSelectElement } from './grid-select-element.component';

interface Client {
  id: string;
  name: string;
  email: string;
  segment: string;
}

// biome-ignore lint/suspicious/noExplicitAny: Story type must be concrete to be rendered by CSF tooling
type Story = StoryObj<GridSelectElement<any>>;

const clients: Client[] = [
  { id: 'c1', name: 'Acme Corporation', email: 'hello@acme.com', segment: 'Enterprise' },
  { id: 'c2', name: 'Globex Industries', email: 'info@globex.com', segment: 'Mid-market' },
  { id: 'c3', name: 'Initech Technologies', email: 'contact@initech.com', segment: 'Enterprise' },
  { id: 'c4', name: 'Umbrella Labs', email: 'sales@umbrella.biz', segment: 'SMB' },
];

/**
 * Local stand-in for the host's paginate call: filters by search and slices the page the way a
 * server would. A real host does this with `usePaginatedDataTable` and reacts to `stateChange`.
 */
const paginateLocal = (state: ServerTableState): DataTableData<Client> => {
  const term = state.search.toLowerCase();
  const matches = clients.filter((c) => c.name.toLowerCase().includes(term));
  const { pageIndex, pageSize } = state.pagination;
  const rows = matches.slice(pageIndex * pageSize, (pageIndex + 1) * pageSize);
  return { count: rows.length, total: matches.length, rows };
};

const firstPage = paginateLocal({
  sorting: [],
  pagination: { pageIndex: 0, pageSize: 10 },
  filter: null,
  search: '',
});

const columns: DataTableColumnDef<Client>[] = [
  {
    id: 'name',
    header: 'Name',
    accessorKey: 'name',
    size: 260,
  },
  {
    id: 'email',
    header: 'Email',
    accessorKey: 'email',
  },
  {
    id: 'segment',
    header: 'Segment',
    accessorKey: 'segment',
    size: 140,
  },
];

const meta: Meta<GridSelectElement<Client>> = {
  title: '@aurora/components/grid-select-element',
  component: GridSelectElement<Client>,
  tags: ['autodocs'],
  argTypes: {
    inputId: {
      control: 'text',
      description:
        "Id applied to the trigger button. Set this to the same id an external `<label hlmFieldLabel>` would target — the component also registers itself as the ancestor `<hlm-field>`'s `BrnLabelable`, so a sibling `<label hlmFieldLabel>` with NO literal `for` resolves it automatically. When left empty, a per-instance generated id is applied to the button and published the same way.",
    },
    value: {
      control: 'text',
      description:
        'Currently selected entity id. `null` means no selection. Binds with `[formField]` (Signal Forms) or `[(value)]`.',
    },
    data: {
      control: 'object',
      description:
        'Server-paginated `DataTableData<T>` of the page the dialog shows. The host fetches it in response to `stateChange` and feeds it back here.',
    },
    columns: {
      control: 'object',
      description:
        '`DataTableColumnDef<T>[]` shared with the list view of the same entity. Headers and cells render via TanStack FlexRender — custom cell components are supported.',
    },
    selected: {
      control: 'object',
      description:
        'The linked entity of the record (for example `initial().permission`). It labels `value` before the user picks anything, so the label never depends on the page `data` holds. A row picked in the dialog replaces it as label source.',
    },
    placeholder: {
      control: 'text',
      description:
        'Trigger label when nothing is selected. Also used as dialog title when `dialogTitle` is empty.',
    },
    dialogTitle: {
      control: 'text',
      description: 'Title of the dialog header. Defaults to `placeholder` when empty.',
    },
    loading: {
      control: 'boolean',
      description: 'Renders a spinner inside the table body while the host is fetching.',
    },
    disabled: {
      control: 'boolean',
      description:
        'Disables the trigger button. The dialog cannot be opened while disabled and the clear button is hidden.',
    },
    showClear: {
      control: 'boolean',
      description:
        'Shows a clear button next to the trigger while `value` is not null. Pressing it sets `value` to `null` without opening the dialog. Use it for nullable relations; same name and meaning as `search-select`.',
    },
    searchPlaceholder: {
      control: 'text',
      description:
        'Placeholder of the dialog search box. When omitted the dialog renders the translated `SearchPlaceholder` key.',
    },
    emptyMessage: {
      control: 'text',
      description: 'Text shown in the dialog when `data` has no rows and is not loading.',
    },
    displayWith: {
      control: false,
      description:
        'Function that renders the trigger label for the selected entity. Defaults to `entity.id`. Override to show a human-readable representation.',
    },
    valueChange: {
      action: 'valueChange',
      description:
        'Emits the newly selected entity id, or `null` when the clear button is pressed. The dialog closes after a pick.',
    },
    stateChange: {
      action: 'stateChange',
      description:
        'Emits `ServerTableState` (sort, page, search; `filter` is always `null`) when the dialog opens — page 0, empty search — and on every sort, page or search change while it is open. Nothing is emitted while the dialog is closed. The host fetches the matching page and updates `data`.',
    },
  },
  args: {
    inputId: 'clientId',
    value: null,
    data: firstPage,
    columns,
    placeholder: 'Select client',
    dialogTitle: 'Pick a client',
    loading: false,
    disabled: false,
    showClear: false,
    emptyMessage: 'No clients found',
    displayWith: (c: Client) => c.name,
  },
  parameters: {
    aurora: {
      category: 'form',
      when: 'Many-to-one relationship picker rendered as a modal table with server-side paging, sorting and search. Use when the consumer wants multiple columns of context to disambiguate the choice (e.g., name + email + segment) over a catalog too large to preload. Runtime target of the YAML `widget.type: grid-select-element`.',
      whenNot:
        'For a typable dropdown with a preloaded catalog, use `SearchSelect`; for server-side search without a table, use `AsyncSearchSelect`. For many-to-many pick, use `GridSelectMultipleElements`. For nested CRUD of child entities, use `GridElementsManagerComponent`.',
    },
  },
};

export default meta;

export const Default: Story = {};

export const WithPreselected: Story = {
  name: 'With preselected value',
  args: {
    value: 'c3',
    selected: clients[2],
  },
  parameters: {
    docs: {
      description: {
        story:
          'Trigger renders the label of `selected` via `displayWith`. Typical edit mode: the host passes the linked entity of the record, so the label shows even though `data` is empty until the dialog opens. If `value` matches neither the picked row nor `selected`, the trigger shows `placeholder`.',
      },
    },
  },
};

export const Clearable: Story = {
  name: 'Nullable relation (showClear)',
  args: {
    value: 'c3',
    selected: clients[2],
    showClear: true,
  },
  parameters: {
    docs: {
      description: {
        story:
          'With `showClear` and a non-null `value`, a clear button sits beside the trigger. Pressing it sets `value` to `null` and shows the placeholder; the dialog does not open. The generator emits `showClear` for relations that do not declare `nullable: false`.',
      },
    },
  },
};

export const Loading: Story = {
  args: {
    loading: true,
    data: { count: 0, total: 0, rows: [] },
  },
  parameters: {
    docs: {
      description: {
        story:
          'Loading state inside the dialog body — a spinner replaces rows while the host fetches the page. The trigger button remains interactive.',
      },
    },
  },
};

export const Empty: Story = {
  args: {
    data: { count: 0, total: 0, rows: [] },
    emptyMessage: 'No results — try a different search',
  },
  parameters: {
    docs: {
      description: {
        story:
          'Empty state inside the dialog. The host controls the message text; the component only renders the string it receives.',
      },
    },
  },
};

export const Disabled: Story = {
  args: {
    disabled: true,
    placeholder: 'Disabled',
  },
  parameters: {
    docs: {
      description: {
        story:
          'Disabled state prevents the dialog from opening. The button receives the native `disabled` attribute; clicks are swallowed by the browser.',
      },
    },
  },
};

export const CustomCells: Story = {
  name: 'With custom cell (badge segment)',
  args: {
    columns: [
      ...columns.slice(0, 2),
      {
        id: 'segment',
        header: 'Segment',
        size: 140,
        cell: (ctx) => {
          const value = ctx.row.original.segment;
          return `<span class="inline-flex rounded-md bg-accent px-2 py-0.5 text-xs font-medium">${value}</span>`;
        },
      },
    ] as DataTableColumnDef<Client>[],
  },
  parameters: {
    docs: {
      description: {
        story:
          'TanStack `columnDef.cell` accepts a function that returns a string. The component renders the returned HTML via `[innerHTML]` inside FlexRender — same pattern as `au-data-table`. For component-based cells use `flexRenderComponent` (see `tag-list.component.ts`).',
      },
    },
  },
};
