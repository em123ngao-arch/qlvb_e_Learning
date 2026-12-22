import React, { useState } from 'react';
import { useTranslation } from '@i18n/translate';
import { Permission } from '@app-types/authorization';

interface PermissionMatrixProps {
  permissions: Permission[];
  selectedIds: Set<number>;
  onToggle: (permId: number) => void;
  readOnly?: boolean;
  lockedIds?: Set<number>;
  lockedHintKey?: string;
}

export const PermissionMatrix: React.FC<PermissionMatrixProps> = ({
  permissions,
  selectedIds,
  onToggle,
  readOnly = false,
  lockedIds,
  lockedHintKey,
}) => {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();
  const filtered = q
    ? permissions.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.codename.toLowerCase().includes(q) ||
          p.module_ten.toLowerCase().includes(q)
      )
    : permissions;

  const grouped = new Map<string, Permission[]>();
  for (const perm of filtered) {
    const mod = perm.module_ten || 'Khác';
    if (!grouped.has(mod)) grouped.set(mod, []);
    grouped.get(mod)!.push(perm);
  }

  return (
    <div className="space-y-5">
      <div className="relative">
        <i className="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-muted text-sm" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('roles.matrixSearchPlaceholder')}
          className="w-full pl-10 pr-3.5 py-2 text-sm text-main"
        />
      </div>

      {grouped.size === 0 ? (
        <div className="text-center py-8 text-secondary">{t('roles.matrixSearchEmpty')}</div>
      ) : (
        Array.from(grouped.entries()).map(([moduleName, items], idx) => (
          <div key={moduleName} className="p-4 rounded-xl bg-surface-elevated border border-border space-y-2">
            <h4 className="font-bold text-primary text-sm">
              {idx + 1}. {moduleName}
            </h4>
            <div className="space-y-1.5">
              {items.map((perm) => {
                const checked = selectedIds.has(perm.id);
                const locked = Boolean(lockedIds?.has(perm.id));
                const disabled = readOnly || (locked && !checked);
                return (
                  <label
                    key={perm.id}
                    className={`flex items-center justify-between gap-3 py-1.5 px-2.5 rounded-lg hover:bg-surface-hover transition-colors ${
                      disabled ? 'opacity-70 cursor-default' : 'cursor-pointer'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-sm text-main font-medium flex items-center gap-2">
                        <span>{perm.name}</span>
                        <span className="text-xs font-mono text-muted">({perm.codename})</span>
                      </div>
                      {locked && lockedHintKey && (
                        <p className="text-xs text-muted">{t(lockedHintKey)}</p>
                      )}
                    </div>
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={disabled}
                      onChange={() => !disabled && onToggle(perm.id)}
                      className="w-4 h-4 accent-primary shrink-0 cursor-pointer"
                    />
                  </label>
                );
              })}
            </div>
          </div>
        ))
      )}
    </div>
  );
};
