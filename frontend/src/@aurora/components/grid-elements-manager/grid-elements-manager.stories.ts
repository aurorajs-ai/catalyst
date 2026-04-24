import type { Meta, StoryObj } from '../../story.types';
import type { DataTableColumnDef } from '../data-table/types';
import { GridElementsManagerComponent } from './grid-elements-manager.component';

interface InvoiceLine {
  id?: string;
  product: string;
  quantity: number;
  price: number;
}

// biome-ignore lint/suspicious/noExplicitAny: Story type must be concrete to be rendered by CSF tooling
type Story = StoryObj<GridElementsManagerComponent<any>>;

const lines: InvoiceLine[] = [
  { id: 'l1', product: 'Widget A', quantity: 10, price: 24.5 },
  { id: 'l2', product: 'Widget B', quantity: 2, price: 129.0 },
  { id: 'l3', product: 'Service — setup', quantity: 1, price: 450.0 },
];

const columns: DataTableColumnDef<InvoiceLine>[] = [
  { id: 'product', header: 'Product', accessorKey: 'product', size: 280 },
  { id: 'quantity', header: 'Qty', accessorKey: 'quantity', size: 80 },
  {
    id: 'price',
    header: 'Price',
    size: 120,
    cell: (ctx) =>
      ctx.row.original.price.toLocaleString(undefined, {
        style: 'currency',
        currency: 'EUR',
      }),
  },
];

const meta: Meta<GridElementsManagerComponent<InvoiceLine>> = {
  title: '@aurora/components/grid-elements-manager',
  component: GridElementsManagerComponent<InvoiceLine>,
  tags: ['autodocs'],
  argTypes: {
    value: {
      control: 'object',
      description:
        'Current array of child rows. The manager renders these in a table and mutates the array ONLY on delete confirmation (emitting the filtered array via `valueChange`). Adds and edits are delegated to the host via events.',
    },
    columns: {
      control: 'object',
      description:
        '`DataTableColumnDef<T>[]` for the data columns. The component appends an internal `actions` column with Edit + Delete icon buttons; the consumer does NOT provide it.',
    },
    label: {
      control: 'text',
      description:
        'Heading rendered above the table. Typically the pluralized child aggregate name (e.g. "Invoice lines", "Contacts").',
    },
    addLabel: {
      control: 'text',
      description: 'Label of the Add button next to the heading.',
    },
    loading: {
      control: 'boolean',
      description: 'Renders a spinner inside the table body while rows are being fetched.',
    },
    disabled: {
      control: 'boolean',
      description:
        'Disables the Add button. Row-level Edit and Delete buttons are not affected by this input (disable them individually via the host form if needed).',
    },
    emptyMessage: {
      control: 'text',
      description: 'Text shown when the array is empty.',
    },
    deleteConfirmTitle: {
      control: 'text',
      description: 'Title of the confirmation alert dialog.',
    },
    deleteConfirmMessage: {
      control: 'text',
      description: 'Description shown inside the confirmation alert dialog.',
    },
    confirmDeleteLabel: {
      control: 'text',
      description: 'Label of the destructive confirmation button in the alert dialog.',
    },
    cancelLabel: {
      control: 'text',
      description: 'Label of the dismiss button in the alert dialog.',
    },
    editAriaLabel: {
      control: 'text',
      description: 'Accessible label for the per-row Edit button.',
    },
    deleteAriaLabel: {
      control: 'text',
      description: 'Accessible label for the per-row Delete button.',
    },
    valueChange: {
      action: 'valueChange',
      description:
        'Emits the filtered array (without the deleted row) after the user confirms a delete. NOT emitted on Add or Edit — the host updates `value` directly after closing its form.',
    },
    addRequested: {
      action: 'addRequested',
      description:
        'Emits when the user clicks the Add button. The host reacts by opening its own dialog with the child aggregate form (pre-filled with defaults).',
    },
    editRequested: {
      action: 'editRequested',
      description:
        'Emits the clicked row when the user clicks per-row Edit. The host opens its own dialog with the child form pre-filled.',
    },
    deleteRequested: {
      action: 'deleteRequested',
      description:
        'Emits the deleted row after the user confirms deletion in the alert dialog. The host can use this for analytics, logging, or server-side side effects — the local array mutation is already handled by the manager (via `valueChange`).',
    },
  },
  args: {
    value: lines,
    columns,
    label: 'Invoice lines',
    addLabel: 'Add line',
    loading: false,
    disabled: false,
    emptyMessage: 'No lines yet — click "Add line" to start.',
    deleteConfirmTitle: 'Delete line?',
    deleteConfirmMessage: 'The line will be removed from the invoice draft. This action cannot be undone.',
    confirmDeleteLabel: 'Delete',
    cancelLabel: 'Cancel',
    editAriaLabel: 'Edit line',
    deleteAriaLabel: 'Delete line',
  },
  parameters: {
    aurora: {
      category: 'form',
      when: 'Nested CRUD editor for one-to-many relationships where the child is a first-class aggregate with its own form (e.g. `Invoice → InvoiceLine`, `BusinessPartner → PartnerContact`). Runtime target of the YAML `webComponent.type: grid-elements-manager`. The host owns the dialog and form for Add / Edit; the manager owns the delete flow end-to-end.',
      whenNot:
        'For many-to-many picking of existing entities, use `GridSelectMultipleElementsComponent`. For many-to-one, use `GridSelectElementComponent` or `AsyncSelectSearchComponent`. Do NOT use this component as a "read-only" list — Add / Edit / Delete are always visible.',
    },
  },
};

export default meta;

export const Default: Story = {};

export const Empty: Story = {
  args: {
    value: [],
  },
  parameters: {
    docs: {
      description: {
        story:
          'Empty state when the parent has no children yet. The Add button remains the primary call to action — it is the only way to populate the list.',
      },
    },
  },
};

export const Loading: Story = {
  args: {
    loading: true,
    value: [],
  },
  parameters: {
    docs: {
      description: {
        story:
          'Loading state while the host is fetching the child rows (e.g. on edit-parent page load before `useGraphqlDetail` resolves).',
      },
    },
  },
};

export const WithRows: Story = {
  name: 'With rows (default dataset)',
  parameters: {
    docs: {
      description: {
        story:
          'The default dataset: three invoice lines demonstrating a mix of unit types and prices. Clicking Edit emits `editRequested(row)`; clicking Delete opens the confirmation alert dialog. The visual baseline story to validate table rendering + action column.',
      },
    },
  },
};

export const DeleteConfirmation: Story = {
  name: 'Delete confirmation flow',
  args: {
    value: [lines[0]],
    deleteConfirmTitle: 'Delete "Widget A"?',
    deleteConfirmMessage:
      '10 units at 24.50 EUR will be removed from this invoice draft. The change only takes effect when you save the parent form.',
  },
  parameters: {
    docs: {
      description: {
        story:
          'Demonstrates the confirmation copy. Custom `deleteConfirmTitle` and `deleteConfirmMessage` allow the host to interpolate row-specific context — this story hardcodes a representative message; in production the host would compute it from the row about to be deleted.',
      },
    },
  },
};

export const TranslatedLabels: Story = {
  name: 'Translated labels (Transloco)',
  args: {
    label: 'Líneas de factura',
    addLabel: 'Añadir línea',
    emptyMessage: 'Sin líneas todavía — pulsa "Añadir línea" para empezar.',
    deleteConfirmTitle: '¿Eliminar línea?',
    deleteConfirmMessage: 'La línea se quitará del borrador. Esta acción no se puede deshacer.',
    confirmDeleteLabel: 'Eliminar',
    cancelLabel: 'Cancelar',
    editAriaLabel: 'Editar línea',
    deleteAriaLabel: 'Eliminar línea',
  },
  parameters: {
    docs: {
      description: {
        story:
          'All user-facing strings are inputs — the host passes already-translated values. The component does not depend on Transloco. Aria labels are translated too, so screen readers announce the correct locale.',
      },
    },
  },
};
