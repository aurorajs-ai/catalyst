export interface NavSubItem {
  title: string;
  translation: string;
  url: string;
  icon?: string;
  items?: NavSubItem[];
  /** Optional permission key the session must hold for this item to be visible. If absent, the item is always visible (backwards compatible). */
  permission?: string;
}

export interface NavItem {
  title: string;
  translation: string;
  url: string;
  icon: string;
  items?: NavSubItem[];
  /** Optional permission key the session must hold for this item to be visible. For groups (items with children), the group is shown only when this permission is held AND at least one child survives its own permission filter. If absent, the item is always visible (backwards compatible). */
  permission?: string;
}

export interface NavUser {
  name: string;
  email: string;
  avatar: string;
}
