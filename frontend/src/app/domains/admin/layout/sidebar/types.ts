export interface NavSubItem {
  title: string;
  url: string;
  icon?: string;
  items?: NavSubItem[];
}

export interface NavItem {
  title: string;
  url: string;
  icon: string;
  items?: NavSubItem[];
}

export interface NavProject {
  name: string;
  url: string;
  icon: string;
}

export interface NavUser {
  name: string;
  email: string;
  avatar: string;
}
