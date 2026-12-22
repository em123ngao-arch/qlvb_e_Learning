import React, { useEffect, useMemo, useRef, useState } from 'react';

export interface SelectOption {
  value: string;
  label: string;
  group?: string;
  icon?: string;
  badge?: React.ReactNode;
}

interface SelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  label?: string;
  required?: boolean;
  leftIcon?: string;
  clearable?: boolean;
  searchable?: boolean;
  disabled?: boolean;
  name?: string;
}

export const Select: React.FC<SelectProps> = ({
  value,
  onChange,
  options,
  placeholder = 'Chọn...',
  label,
  required = false,
  leftIcon,
  clearable = false,
  searchable = false,
  disabled = false,
  name,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const selected = useMemo(() => options.find((o) => o.value === value), [options, value]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) => o.label.toLowerCase().includes(q) || (o.group && o.group.toLowerCase().includes(q))
    );
  }, [options, query]);

  const grouped = useMemo(() => {
    const map = new Map<string, SelectOption[]>();
    for (const opt of filtered) {
      const g = opt.group || '';
      if (!map.has(g)) map.set(g, []);
      map.get(g)!.push(opt);
    }
    return Array.from(map.entries());
  }, [filtered]);

  return (
    <div ref={wrapperRef} className="relative w-full" data-name={name}>
      {label && (
        <label className="block text-sm font-semibold text-secondary mb-1.5">
          {label} {required && <span className="text-danger">*</span>}
        </label>
      )}
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        className="w-full flex items-center justify-between gap-2 px-3.5 py-2 text-sm bg-surface border border-border rounded-xl text-main disabled:opacity-50 disabled:cursor-not-allowed hover:border-primary transition-all cursor-pointer"
      >
        <span className="flex items-center gap-2 min-w-0 truncate">
          {leftIcon && <i className={`fa-solid ${leftIcon} text-muted text-xs shrink-0`} />}
          <span className={`truncate ${selected && selected.value !== '' ? 'text-main' : 'text-muted'}`}>
            {selected ? selected.label : placeholder}
          </span>
        </span>
        <span className="flex items-center gap-1.5 shrink-0">
          {clearable && value !== '' && !disabled && (
            <span
              role="button"
              tabIndex={0}
              aria-label="Clear"
              onClick={(e) => {
                e.stopPropagation();
                onChange('');
                setOpen(false);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.stopPropagation();
                  onChange('');
                }
              }}
              className="text-muted hover:text-danger px-1"
            >
              <i className="fa-solid fa-xmark text-xs" />
            </span>
          )}
          <i className={`fa-solid fa-chevron-down text-xs text-muted transition-transform ${open ? 'rotate-180' : ''}`} />
        </span>
      </button>

      {open && (
        <div className="absolute z-50 mt-1.5 w-full bg-surface border border-border rounded-xl shadow-lg overflow-hidden animate-fade-in">
          {searchable && (
            <div className="p-2 border-b border-border bg-surface-elevated">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm..."
                className="w-full px-3 py-1.5 text-sm bg-surface border border-border rounded-lg text-main"
                autoFocus
              />
            </div>
          )}
          <div className="max-h-60 overflow-y-auto p-1">
            {filtered.length === 0 ? (
              <div className="px-3 py-4 text-center text-xs text-muted">Không có dữ liệu</div>
            ) : (
              grouped.map(([groupName, items]) => (
                <div key={groupName || '_default'}>
                  {groupName && (
                    <div className="px-3 py-1 text-xs font-bold uppercase tracking-wider text-muted bg-surface-elevated/60">
                      {groupName}
                    </div>
                  )}
                  {items.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        onChange(opt.value);
                        setOpen(false);
                        setQuery('');
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-left text-sm rounded-lg transition-colors cursor-pointer ${
                        opt.value === value
                          ? 'bg-primary-subtle text-primary font-semibold'
                          : 'text-main hover:bg-surface-hover'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        {opt.icon && <i className={`fa-solid ${opt.icon} text-xs`} />}
                        <span className="truncate">{opt.label}</span>
                      </span>
                      {opt.badge}
                    </button>
                  ))}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
