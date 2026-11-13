export interface NavItem {
  id: string;
  label: string;
  href: string;
  location: string;
  column: string | null;
  order: number;
  visible: boolean;
  parentId: string | null;
  children?: NavItem[];
}

export interface NavItemInput {
  label: string;
  href: string;
  location?: string;
  column?: string | null;
  order?: number;
  visible?: boolean;
  parentId?: string | null;
}
