export type ThemeMode = 'light' | 'dark';

export interface ThemeOption {
  id: ThemeMode;
  name: string;
  icon: string;
  description: string;
  previewGradient: string;
  borderPreview: string;
}
