import type { ComponentType } from 'react';
import type { ActivePageId } from '@app-types/navigation';

export interface ModulePage {
  id: ActivePageId;
  path: string;
  matches: (pathname: string) => boolean;
}

export type ModuleRoute =
  | { path: string; Component: ComponentType; public?: boolean }
  | { path: string; redirectTo: string };
