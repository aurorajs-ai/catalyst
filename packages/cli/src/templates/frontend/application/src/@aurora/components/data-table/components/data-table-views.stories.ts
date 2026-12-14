import type { Meta, StoryObj } from '../../../story.types';
import { DataTableViews } from './data-table-views.component';

type Story = StoryObj<DataTableViews>;

const meta: Meta<DataTableViews> = {
  title: '@aurora/components/data-table/data-table-views',
  component: DataTableViews,
  tags: ['autodocs'],
  argTypes: {
    tableId: {
      control: 'text',
      description:
        'Stable identity of the list (`<bc>.<module>.<variant>`). The saved views belong to it; the server lists only the views visible to the account for this id.',
    },
    workingState: {
      control: false,
      description:
        'The `UrlWorkingStateBinding` of the list (`useUrlWorkingState`): the manager reads the active view, the views snapshot and the serialized params from it, and drives `applyView`, `markActive` and `reloadViews`.',
    },
    columnToggle: {
      control: false,
      description:
        'The `<au-column-toggle>` of the same list, passed by template reference. A view carries a column layout: choosing one calls `applyLayout`, «Vista predeterminada» calls `reset`.',
    },
    columns: {
      control: 'object',
      description:
        'The `FilterableColumn[]` the filter control receives. They name the leaves of the filter in the save dialog summary.',
    },
    relationSources: {
      control: 'object',
      description:
        'Data sources of the relation filter columns, keyed by column id. Needed only to describe relation leaves by name in the summary.',
    },
  },
  parameters: {
    aurora: {
      category: 'data-table',
      when: 'A route-owning list whose users want to save, share and switch between named combinations of filter, sort and column layout, placed beside the search box. It renders nothing when the application has no views store.',
      whenNot:
        'For changing the filter of the current list only, use `TableFilters`; for showing or reordering columns only, use `ColumnToggle`. `DataTableViews` stores nothing about search, page or page size and does not belong on embedded lists, m2m managers or selection dialogs.',
    },
    docs: {
      description: {
        component:
          'Context-dependent: it needs a `DataTableViewsStore` binding (the `tools` package binds one; the scaffold default makes the component render nothing), `CurrentAccountService` for ownership, `iam.sudo` and `tools.tableView.share`, a `UrlWorkingStateBinding` and a `ColumnToggle` instance. It is not instantiable alone, so there is no runnable `Default` args-only render; the variants below describe the states a list shows once those are wired.',
      },
    },
  },
};

export default meta;

export const Default: Story = {
  name: 'Standalone list with views',
  parameters: {
    docs: {
      description: {
        story:
          "The selector shows «Mis vistas» («Vista predeterminada» first, then the account's personal views) and «Del equipo» (shared views); the active view is checked and carries a «Modificada» mark when filter, sort or columns differ from it. Choosing a view applies its filter and sort without touching search or page. A `play` interaction, when Storybook is reintroduced, would open the menu, choose a view and assert that `applyView` ran once and the list kept its search.",
      },
    },
  },
};

export const ShareableAccount: Story = {
  name: 'Account that may share views',
  parameters: {
    docs: {
      description: {
        story:
          'With `tools.tableView.share` and at least one direct tenant, the save dialog offers «Compartir con el equipo»; with several direct tenants it also asks which one. Without either condition the switch is absent and the view is saved as personal. Edit and delete appear only for the owner, or for `iam.sudo` on a shared view; deleting a shared view warns that other users will stop seeing it.',
      },
    },
  },
};
