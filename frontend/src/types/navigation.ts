export type ActivePageId =
  | 'dashboard'
  | 'organizations'
  | 'positions'
  | 'employees'
  | 'roles'
  | 'courses'
  | 'profile'
  | 'password'
  | 'settings';

export interface SubMenuItem {
  id: ActivePageId;
  label: string;
  icon: string;
  description?: string;
}

export interface MainModule {
  id: string;
  label: string;
  shortLabel: string;
  icon: string;
  teamTag: string;
  defaultPage: ActivePageId;
  subItems: SubMenuItem[];
}
