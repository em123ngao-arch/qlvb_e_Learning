export type CourseStatus = 'NHAP' | 'DANG_MO' | 'DA_DONG';

export interface CourseCategory {
  id: number;
  ten: string;
  mo_ta: string;
  thu_tu_hien_thi: number;
  course_count: number;
  created_at?: string;
  updated_at?: string;
}

export interface Course {
  id: number;
  ma_khoa_hoc: string;
  ten: string;
  mo_ta: string;
  danh_muc: number;
  danh_muc_ten: string;
  don_vi: number;
  don_vi_ten: string;
  giang_vien: number;
  giang_vien_ten: string;
  giang_vien_username: string;
  nguoi_tao: number | null;
  nguoi_tao_ten: string;
  trang_thai: CourseStatus;
  anh_bia?: string | null;
  anh_bia_url: string;
  can_edit: boolean;
  can_delete: boolean;
  can_change_status: boolean;
  created_at: string;
  updated_at: string;
}

export interface CourseOptionCategory {
  id: number;
  ten: string;
  thu_tu_hien_thi: number;
}

export interface CourseOptionUnit {
  id: number;
  ten: string;
}

export interface CourseOptionInstructor {
  id: number;
  ho_ten: string;
  username: string;
  don_vi_id: number | null;
  don_vi_ten: string;
}

export interface CourseOptionsResponse {
  categories: CourseOptionCategory[];
  units: CourseOptionUnit[];
  instructors: CourseOptionInstructor[];
}

export interface CoursePaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}
