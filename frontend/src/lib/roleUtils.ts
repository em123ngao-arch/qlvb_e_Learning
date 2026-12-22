import { SupportedLanguage } from '@i18n/translate';

const GROUP_NAME_EN: Record<string, string> = {
  'quản trị hệ thống': 'System Administrator',
  'quản lý đào tạo': 'Training Manager',
  'giảng viên': 'Lecturer',
  'học viên / chuyên viên': 'Student / Staff',
};

export function formatGroupName(groupName?: string, lang: SupportedLanguage = 'vi'): string {
  if (!groupName) return '';
  if (lang === 'en') {
    return GROUP_NAME_EN[groupName.trim().toLowerCase()] || groupName;
  }
  return groupName;
}
