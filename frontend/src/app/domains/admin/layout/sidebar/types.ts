export interface NavSubItem {
  title: string;
  translation: string;
  url: string;
  icon?: string;
  items?: NavSubItem[];
}

export interface NavItem {
  title: string;
  translation: string;
  url: string;
  icon: string;
  items?: NavSubItem[];
}

export interface NavUser {
  name: string;
  email: string;
  avatar: string;
}
