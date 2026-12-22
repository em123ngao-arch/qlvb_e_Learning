import React from 'react';

export type LogoSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export interface LogoProps {
  size?: LogoSize;
  iconOnly?: boolean;
  className?: string;
}

const ICON_SIZE: Record<LogoSize, string> = {
  xs: 'w-6 h-6 text-xs',
  sm: 'w-7 h-7 text-xs',
  md: 'w-8 h-8 text-sm',
  lg: 'w-9 h-9 text-base',
  xl: 'w-10 h-10 text-lg',
};

export const Logo: React.FC<LogoProps> = ({ size = 'md', iconOnly = false, className = '' }) => {
  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <span
        className={`${ICON_SIZE[size]} rounded-xl bg-gradient-to-tr from-primary to-info text-white flex items-center justify-center shadow-sm shrink-0`}
      >
        <i className="fa-solid fa-graduation-cap" />
      </span>
      {!iconOnly && (
        <span className="flex flex-col leading-tight min-w-0">
          <span className="font-extrabold text-sm sm:text-base tracking-tight text-main truncate">
            ITC <span className="text-primary">E-Learning</span>
          </span>
        </span>
      )}
    </span>
  );
};
