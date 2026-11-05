import type { Meta, StoryObj } from '../../story.types';
import { StringList } from './string-list.component';

type Story = StoryObj<StringList>;

const REDIRECT_URIS = [
  'https://app.aurora.avvale.com/callback',
  'https://app.aurora.avvale.com/oauth/callback',
  'https://app.aurora.avvale.com/auth/return',
  'https://admin.aurora.avvale.com/callback',
];

const meta: Meta<StringList> = {
  title: '@aurora/components/string-list',
  component: StringList,
  tags: ['autodocs'],
  argTypes: {
    value: {
      control: 'object',
      description:
        'The committed `string[]`. Two-way (`model`): binds with `[formField]` on a Signal Forms field or with `[value]` + `(valueChange)`.',
    },
    mode: {
      control: { type: 'select', options: ['dialog', 'inline'] },
      description:
        '`dialog` (default): a one-line trigger that opens a dialog editing a draft, committed on Apply. `inline`: a collapsible panel that writes every change at once, with a single-level undo.',
    },
    label: {
      control: 'text',
      description: 'Dialog title; also part of the trigger accessible name.',
    },
    inputId: {
      control: 'text',
      description:
        'Forwarded as `id` to the trigger (dialog) or the panel header (inline) so an external `<label for>` targets it.',
    },
    insertPosition: {
      control: { type: 'select', options: ['end', 'start'] },
      description:
        'Where new entries are stored in the array. Existing indexes are kept with `end` (default). Display order is not affected: entries added in the session are listed first.',
    },
    sortable: {
      control: 'boolean',
      description:
        'Drag the grip handle, or press Alt+ArrowUp / Alt+ArrowDown on it, to reorder. Disabled while a search is active. Ignored when `alphabetical` is on.',
    },
    alphabetical: {
      control: 'boolean',
      description:
        'Keeps the stored array sorted (runtime locale, case and accent insensitive). Overrides `sortable` and `insertPosition`; a dev-mode warning is logged once when both are set.',
    },
    bulkAdd: {
      control: 'boolean',
      description:
        'Splits pasted or typed text by `separators` and shows the Bulk add button. When false a comma-separated text is one entry.',
    },
    separators: {
      control: false,
      description:
        'RegExp used to split a multi-value text. Defaults to line breaks, commas and semicolons.',
    },
    validator: {
      control: false,
      description:
        'Optional `(value) => string | null`. Return the already translated message to reject a value; it is shown verbatim under the input.',
    },
    translations: {
      control: 'object',
      description:
        '`Partial<StringListTexts>` merged over the English defaults. Texts that carry a count or a value are functions. The component never imports a translation library.',
    },
    disabled: {
      control: 'boolean',
      description:
        'Filled by `[formField]`. Renders the muted View trigger and a view-only dialog.',
    },
    readonly: {
      control: 'boolean',
      description: 'Same view-only rendering as `disabled`.',
    },
    invalid: {
      control: 'boolean',
      description:
        'Filled by `[formField]`. Adds the destructive border and ring; the error message belongs to the surrounding field.',
    },
    valueChange: {
      action: 'valueChange',
      description:
        'Emitted with the new array when the change is committed (Apply in dialog mode, at once inline).',
    },
    touch: {
      action: 'touch',
      description:
        'Emitted after the dialog closes (dialog) or when focus leaves the panel (inline).',
    },
  },
  args: {
    value: REDIRECT_URIS,
    mode: 'dialog',
    label: 'Redirect URIs',
    insertPosition: 'end',
    sortable: false,
    alphabetical: false,
    bulkAdd: true,
    disabled: false,
    readonly: false,
    invalid: false,
  },
  parameters: {
    aurora: {
      category: 'form',
      when: 'Use to edit a free-text string[] with tens or hundreds of entries (redirect URIs, scopes, domains, IPs) where search, bulk add and remove matter more than seeing every value at once.',
      whenNot:
        'Not for choosing among a given set of options: use `multiple-search-select` (or a select over an enum array) instead.',
    },
    docs: {
      description: {
        component:
          'Editor for string[] values with many entries. Dialog mode: a 32px line with the item count and a preview; the dialog edits a draft that Apply commits. Inline mode: a collapsible panel that writes every change at once, with an undo bar for the last removal. A Signal Forms value control (no CVA) with no Transloco dependency: texts arrive through `translations`. Inside another dialog an outside click closes only the list (Brain patch in `patches/`).',
      },
    },
  },
};

export default meta;

// ─── Default ─────────────────────────────────────────────────────────────────

export const Default: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Dialog mode with four URIs. The trigger shows "4 items in the list" and the first two values. When Storybook is reintroduced, a `play` interaction would: click the trigger, type a new URI, press Enter, click Apply and assert that `valueChange` emits the original four plus the new one at the end.',
      },
    },
  },
};

// ─── Inline ──────────────────────────────────────────────────────────────────

export const Inline: Story = {
  args: { mode: 'inline' },
  parameters: {
    docs: {
      description: {
        story:
          'Inline mode: the panel lives inside the form, useful when the form is already inside a dialog or sheet and stacking modals is not wanted. Every add or remove is written at once; removing shows a bar with Undo that puts the value back at its original index and disappears when another entry is added. When Storybook is reintroduced, a `play` interaction would: expand the panel, remove the second entry, assert the undo bar reads "Removed «…»", click Undo and assert the original order is back.',
      },
    },
  },
};

// ─── Readonly ────────────────────────────────────────────────────────────────

export const Readonly: Story = {
  args: { readonly: true },
  parameters: {
    docs: {
      description: {
        story:
          'Read-only (or `disabled` from Signal Forms): muted background and a "View" action. The dialog opens without the add field, remove buttons or footer, with only search and the list. When Storybook is reintroduced, a `play` interaction would: open the dialog and assert there is no Apply button and no remove buttons.',
      },
    },
  },
};

// ─── Sortable ────────────────────────────────────────────────────────────────

export const Sortable: Story = {
  args: { sortable: true },
  parameters: {
    docs: {
      description: {
        story:
          'With `sortable` every row has a handle; drag it (a 2px line marks the target) or move it with Alt+ArrowUp / Alt+ArrowDown, announced as "Moved to position N of M". Disabled while a search is active. When Storybook is reintroduced, a `play` interaction would: focus the second handle, press Alt+ArrowDown and assert the live region announces position 3.',
      },
    },
  },
};

// ─── Many entries ────────────────────────────────────────────────────────────

export const ManyEntries: Story = {
  args: {
    value: Array.from({ length: 60 }, (_, index) => `B${String(index + 1).padStart(8, '0')}`),
    label: 'Supplier tax ids',
  },
  parameters: {
    docs: {
      description: {
        story:
          'Sixty entries, more than fit on screen. The dialog never grows past 90vh: the list scrolls, and in "Add in bulk" the textarea scrolls instead of growing, so the header and the Cancel / Apply footer stay visible. When Storybook is reintroduced, a `play` interaction would: open the dialog on a 600px-high viewport, switch to bulk add, paste 80 lines and assert the Apply button is inside the viewport.',
      },
    },
  },
};

// ─── With validator ──────────────────────────────────────────────────────────

export const WithValidator: Story = {
  args: {
    validator: (value: string) =>
      /^https:\/\//.test(value) ? null : `«${value}» is not a valid https URI.`,
  },
  parameters: {
    docs: {
      description: {
        story:
          'The `validator` rejects values that do not start with https:// and its message, already translated by the consumer, is shown verbatim under the field. In a multi-value entry the valid ones are added and the number rejected is reported. When Storybook is reintroduced, a `play` interaction would: type "ftp://x", press Enter and assert the message appears and the list is unchanged.',
      },
    },
  },
};

// ─── Translated ──────────────────────────────────────────────────────────────

export const Translated: Story = {
  args: {
    label: 'URIs de redirección',
    translations: {
      itemsInList: (n: number) =>
        n === 1 ? '1 elemento en el listado' : `${n} elementos en el listado`,
      emptyList: 'Sin elementos en el listado',
      previewMore: (n: number) => `y ${n} más`,
      add: 'Añadir',
      view: 'Ver',
      description: 'Busca, añade o elimina elementos.',
      descriptionBulk:
        'Busca, añade o elimina elementos. Pega una lista en el buscador para añadir varios a la vez.',
      searchPlaceholder: 'Buscar o añadir elemento…',
      clearSearch: 'Borrar búsqueda',
      reordered: 'Orden cambiado',
      bulkAdd: 'Añadir en bloque',
      cancel: 'Cancelar',
      apply: 'Aplicar',
      noChanges: 'Sin cambios',
      newBadge: 'Nuevo',
      undo: 'Deshacer',
    },
  },
  parameters: {
    docs: {
      description: {
        story:
          'Spanish texts passed through `translations`: it is a `Partial`, so whatever is missing stays in English. Count texts are functions, so the consumer decides singular and plural. In Aurora the generated form builds them from the `StringList.*` keys.',
      },
    },
  },
};
