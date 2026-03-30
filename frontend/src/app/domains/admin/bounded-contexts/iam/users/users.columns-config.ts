export interface ColumnConfig {
  key: string;
  label: string;
  sortable?: boolean;
}

export const usersColumnsConfig: ColumnConfig[] = [
  { key: 'name', label: 'Name', sortable: true },
  { key: 'email', label: 'Email', sortable: true },
  { key: 'role', label: 'Role', sortable: true },
  { key: 'status', label: 'Status', sortable: false },
];
