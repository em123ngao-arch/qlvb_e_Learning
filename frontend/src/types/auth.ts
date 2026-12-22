export interface UserSession {
  id?: number;
  username: string;
  fullName: string;
  role: 'admin' | 'staff';
  roleTitle: string;
  token: string;
  don_vi_id?: number;
  donViId?: number;
  department?: string;
  unit?: string;
  email?: string;
}
