import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from '@i18n/translate';
import { ApiError, apiClient, downloadBlob } from '@lib/apiClient';
import { usePermissions } from '@lib/permissions';
import { PaginatedResponse, Region, RegionFormData, Unit, UnitFormData } from '@app-types/organization';
import { Button } from '@components/common/Button';
import { Badge } from '@components/common/Badge';
import { Select } from '@components/common/Select';
import { RegionModal } from './components/RegionModal';
import { UnitModal } from './components/UnitModal';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';

const PAGE_SIZE = 10;

export default function OrganizationsPage() {
  const { t, currentLang } = useTranslation();
  const { can } = usePermissions();

  const showRowActions = can('change_donvi') || can('delete_donvi');
  const canExport = can('export_donvi');
  const showRegionRowActions = showRowActions || canExport;

  const [activeTab, setActiveTab] = useState<'regions' | 'units'>('regions');
  const [dropdownRegions, setDropdownRegions] = useState<Region[]>([]);
  const [regions, setRegions] = useState<Region[]>([]);
  const [regionsTotal, setRegionsTotal] = useState(0);
  const [regionPage, setRegionPage] = useState(1);
  const [regionSearchQuery, setRegionSearchQuery] = useState('');
  const [expandedRegionIds, setExpandedRegionIds] = useState<Set<number>>(new Set());

  const [allUnits, setAllUnits] = useState<Unit[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [unitsTotal, setUnitsTotal] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedRegionId, setSelectedRegionId] = useState('');
  const [selectedUnitId, setSelectedUnitId] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [pickedRegionIds, setPickedRegionIds] = useState<Set<number>>(new Set());
  const [pickedUnitIds, setPickedUnitIds] = useState<Set<number>>(new Set());
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [accessDenied, setAccessDenied] = useState(false);
  const [toastMessage, setToastMessage] = useState<{ textKey: string; isError?: boolean } | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [isRegionModalOpen, setIsRegionModalOpen] = useState(false);
  const [editingRegion, setEditingRegion] = useState<Region | null>(null);
  const [deletingRegion, setDeletingRegion] = useState<Region | null>(null);
  const [regionDeleteErrorKey, setRegionDeleteErrorKey] = useState<string | null>(null);
  const [isSubmittingRegion, setIsSubmittingRegion] = useState(false);
  const [isDeletingRegion, setIsDeletingRegion] = useState(false);

  const [isUnitModalOpen, setIsUnitModalOpen] = useState(false);
  const [editingUnit, setEditingUnit] = useState<Unit | null>(null);
  const [deletingUnit, setDeletingUnit] = useState<Unit | null>(null);
  const [unitDeleteErrorKey, setUnitDeleteErrorKey] = useState<string | null>(null);
  const [isSubmittingUnit, setIsSubmittingUnit] = useState(false);
  const [isDeletingUnit, setIsDeletingUnit] = useState(false);

  const showToast = useCallback((textKey: string, isError = false) => {
    setToastMessage({ textKey, isError });
    setTimeout(() => setToastMessage(null), 3500);
  }, []);

  const handleLoadError = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError && err.status === 403) {
        setAccessDenied(true);
        return;
      }
      showToast('organizations.messages.fetchError', true);
    },
    [showToast]
  );

  const toggleInSet = (set: Set<number>, id: number) => {
    const next = new Set(set);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  };

  useEffect(() => {
    let ignore = false;
    apiClient.get<Region[]>('/api/organizations/regions/?all=true')
      .then((res) => { if (!ignore && Array.isArray(res)) setDropdownRegions(res); })
      .catch(() => {});

    apiClient.get<Unit[]>('/api/organizations/units/?all=true')
      .then((res) => { if (!ignore && Array.isArray(res)) setAllUnits(res); })
      .catch((err) => { if (!ignore) handleLoadError(err); });
    return () => { ignore = true; };
  }, [reloadKey, handleLoadError]);

  useEffect(() => {
    let ignore = false;
    const params = new URLSearchParams({ page: String(regionPage) });
    if (regionSearchQuery.trim()) params.append('search', regionSearchQuery.trim());
    apiClient.get<PaginatedResponse<Region>>(`/api/organizations/regions/?${params.toString()}`)
      .then((res) => {
        if (ignore) return;
        setRegions(res.results || []);
        setRegionsTotal(res.count || 0);
      })
      .catch((err) => { if (!ignore) handleLoadError(err); });
    return () => { ignore = true; };
  }, [regionPage, regionSearchQuery, reloadKey, handleLoadError]);

  useEffect(() => {
    let ignore = false;
    const params = new URLSearchParams({ page: String(currentPage) });
    if (selectedRegionId) params.append('region_id', selectedRegionId);
    if (searchQuery.trim()) params.append('search', searchQuery.trim());
    apiClient.get<PaginatedResponse<Unit>>(`/api/organizations/units/?${params.toString()}`)
      .then((res) => {
        if (ignore) return;
        setUnits(res.results || []);
        setUnitsTotal(res.count || 0);
        setIsLoading(false);
      })
      .catch((err) => {
        if (ignore) return;
        handleLoadError(err);
        setIsLoading(false);
      });
    return () => { ignore = true; };
  }, [currentPage, selectedRegionId, searchQuery, reloadKey, handleLoadError]);

  const reloadAll = () => setReloadKey((k) => k + 1);

  const handleSaveRegion = async (formData: RegionFormData) => {
    setIsSubmittingRegion(true);
    try {
      if (editingRegion) {
        await apiClient.put(`/api/organizations/regions/${editingRegion.id}/`, formData);
        showToast('organizations.messages.updateSuccess');
      } else {
        await apiClient.post('/api/organizations/regions/', formData);
        showToast('organizations.messages.createSuccess');
      }
      reloadAll();
    } finally {
      setIsSubmittingRegion(false);
    }
  };

  const handleConfirmDeleteRegion = async () => {
    if (!deletingRegion) return;
    setIsDeletingRegion(true);
    try {
      await apiClient.delete(`/api/organizations/regions/${deletingRegion.id}/`);
      setDeletingRegion(null);
      setRegionDeleteErrorKey(null);
      showToast('organizations.messages.deleteSuccess');
      reloadAll();
    } catch (err: unknown) {
      const apiErr = err instanceof ApiError ? err.data : null;
      setRegionDeleteErrorKey(String(apiErr?.key || apiErr?.detail || 'organizations.messages.regionHasUnits'));
    } finally {
      setIsDeletingRegion(false);
    }
  };

  const handleSaveUnit = async (formData: UnitFormData) => {
    setIsSubmittingUnit(true);
    try {
      if (editingUnit) {
        await apiClient.put(`/api/organizations/units/${editingUnit.id}/`, formData);
        showToast('organizations.messages.updateSuccess');
      } else {
        await apiClient.post('/api/organizations/units/', formData);
        showToast('organizations.messages.createSuccess');
      }
      reloadAll();
    } finally {
      setIsSubmittingUnit(false);
    }
  };

  const handleConfirmDeleteUnit = async () => {
    if (!deletingUnit) return;
    setIsDeletingUnit(true);
    try {
      await apiClient.delete(`/api/organizations/units/${deletingUnit.id}/`);
      setDeletingUnit(null);
      setUnitDeleteErrorKey(null);
      showToast('organizations.messages.deleteSuccess');
      reloadAll();
    } catch (err: unknown) {
      const apiErr = err instanceof ApiError ? err.data : null;
      setUnitDeleteErrorKey(String(apiErr?.key || apiErr?.detail || 'organizations.messages.deleteError'));
    } finally {
      setIsDeletingUnit(false);
    }
  };

  const exportDirectory = async (scope: {
    regionId: string;
    unitId: string;
    search: string;
    regionIds?: number[];
    unitIds?: number[];
  }) => {
    setIsExporting(true);
    try {
      const params = new URLSearchParams({ lang: currentLang });
      if (scope.regionId) params.append('region_id', scope.regionId);
      if (scope.unitId) params.append('unit_id', scope.unitId);
      if (scope.search) params.append('search', scope.search);
      if (scope.regionIds?.length) params.append('region_ids', scope.regionIds.join(','));
      if (scope.unitIds?.length) params.append('unit_ids', scope.unitIds.join(','));
      await downloadBlob(`/api/organizations/units/export/?${params.toString()}`, t('organizations.exportFilename'));
      showToast('organizations.messages.exportSuccess');
    } catch {
      showToast('organizations.messages.exportError', true);
    } finally {
      setIsExporting(false);
    }
  };

  const pickedCount = pickedRegionIds.size + pickedUnitIds.size;
  const dropdownUnits = selectedRegionId ? allUnits.filter((u) => String(u.khoi) === selectedRegionId) : [];
  const pickedUnit = selectedUnitId ? dropdownUnits.find((u) => String(u.id) === selectedUnitId) : undefined;
  const keyword = searchQuery.trim().toLowerCase();
  const shownUnits = pickedUnit
    ? !keyword || [pickedUnit.ten, pickedUnit.dien_thoai, pickedUnit.email, pickedUnit.dia_chi].some((v) => (v ?? '').toLowerCase().includes(keyword))
      ? [pickedUnit]
      : []
    : units;
  const shownTotal = pickedUnit ? shownUnits.length : unitsTotal;
  const totalUnitPages = Math.max(1, Math.ceil(shownTotal / PAGE_SIZE));
  const totalRegionPages = Math.max(1, Math.ceil(regionsTotal / PAGE_SIZE));

  return (
    <div className="space-y-6 animate-fade-in">
      {toastMessage && (
        <div
          role="alert"
          className={`fixed top-5 left-1/2 -translate-x-1/2 z-[9999] px-5 py-3 rounded-xl shadow-2xl flex items-center gap-2.5 text-sm font-semibold ${
            toastMessage.isError ? 'bg-danger text-white' : 'bg-success text-white'
          }`}
        >
          <i className={`fa-solid ${toastMessage.isError ? 'fa-circle-xmark' : 'fa-circle-check'}`} />
          {t(toastMessage.textKey)}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface p-6 rounded-2xl border border-border">
        <div>
          <h1 className="text-2xl font-bold text-main flex items-center gap-2.5">
            <i className="fa-solid fa-sitemap text-primary" />
            {t('organizations.title')}
          </h1>
          <p className="text-secondary text-sm mt-1">{t('organizations.desc')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {canExport && pickedCount > 0 && (
            <>
              <Button
                variant="primary"
                icon="fa-file-excel"
                isLoading={isExporting}
                onClick={() =>
                  exportDirectory({
                    regionId: '',
                    unitId: '',
                    search: '',
                    regionIds: Array.from(pickedRegionIds),
                    unitIds: Array.from(pickedUnitIds),
                  })
                }
              >
                {t('organizations.actions.exportSelected', { count: pickedCount })}
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  setPickedRegionIds(new Set());
                  setPickedUnitIds(new Set());
                }}
              >
                {t('organizations.actions.clearSelection')}
              </Button>
            </>
          )}

          {canExport && (
            <Button
              variant="outline"
              icon="fa-file-excel"
              isLoading={isExporting}
              onClick={() =>
                activeTab === 'units'
                  ? exportDirectory({ regionId: selectedRegionId, unitId: selectedUnitId, search: searchQuery.trim() })
                  : exportDirectory({ regionId: '', unitId: '', search: '' })
              }
            >
              {t('organizations.actions.exportExcel')}
            </Button>
          )}

          {can('add_donvi') && (
            <Button
              variant="primary"
              icon="fa-plus"
              onClick={() => {
                if (activeTab === 'regions') {
                  setEditingRegion(null);
                  setIsRegionModalOpen(true);
                } else {
                  setEditingUnit(null);
                  setIsUnitModalOpen(true);
                }
              }}
            >
              {activeTab === 'regions' ? t('organizations.region.addBtn') : t('organizations.unit.addBtn')}
            </Button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-border gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('regions')}
          className={`px-5 py-3 font-bold text-sm border-b-2 transition-all cursor-pointer flex items-center gap-2 ${
            activeTab === 'regions' ? 'border-primary text-primary' : 'border-transparent text-secondary hover:text-main'
          }`}
        >
          <i className="fa-solid fa-layer-group" />
          {t('organizations.tabs.regions')}
          <span className="text-xs px-2 py-0.5 rounded-full bg-surface-elevated border border-border">{regionsTotal}</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('units')}
          className={`px-5 py-3 font-bold text-sm border-b-2 transition-all cursor-pointer flex items-center gap-2 ${
            activeTab === 'units' ? 'border-primary text-primary' : 'border-transparent text-secondary hover:text-main'
          }`}
        >
          <i className="fa-solid fa-building" />
          {t('organizations.tabs.units')}
          <span className="text-xs px-2 py-0.5 rounded-full bg-surface-elevated border border-border">{unitsTotal}</span>
        </button>
      </div>

      {accessDenied ? (
        <div role="alert" className="bg-surface border border-border rounded-2xl py-12 text-center text-danger">
          <i className="fa-solid fa-circle-exclamation text-3xl mb-2 block" />
          {t('organizations.messages.permissionDenied')}
        </div>
      ) : activeTab === 'regions' ? (
        <div className="space-y-4">
          <div className="relative max-w-md">
            <i className="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-muted text-sm" />
            <input
              type="text"
              value={regionSearchQuery}
              onChange={(e) => {
                setRegionSearchQuery(e.target.value);
                setRegionPage(1);
              }}
              placeholder={t('organizations.actions.regionSearchPlaceholder')}
              className="w-full pl-10 pr-3.5 py-2 text-sm text-main"
            />
          </div>

          <div className="bg-surface border border-border rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead className="bg-surface-elevated text-secondary text-xs uppercase font-bold border-b border-border">
                  <tr>
                    <th className="px-4 py-3 text-center w-20">{t('organizations.table.priority')}</th>
                    <th className="px-4 py-3">{t('organizations.table.regionName')}</th>
                    <th className="px-4 py-3 text-center">{t('organizations.table.unitCount')}</th>
                    {showRegionRowActions && <th className="px-4 py-3 text-center w-36">{t('organizations.table.actions')}</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {regions.length === 0 ? (
                    <tr>
                      <td colSpan={showRegionRowActions ? 4 : 3} className="text-center py-10 text-secondary">
                        {t('organizations.table.emptyRegions')}
                      </td>
                    </tr>
                  ) : (
                    regions.map((region) => {
                      const subUnits = allUnits.filter((u) => u.khoi === region.id);
                      const isExpanded = expandedRegionIds.has(region.id);
                      return (
                        <React.Fragment key={region.id}>
                          <tr className="hover:bg-surface-hover transition-colors">
                            <td className="px-4 py-3 text-center font-bold text-main">
                              <label className="inline-flex items-center gap-2 cursor-pointer">
                                {canExport && (
                                  <input
                                    type="checkbox"
                                    aria-label={t('organizations.actions.selectRegion', { name: region.ten })}
                                    checked={pickedRegionIds.has(region.id)}
                                    onChange={() => setPickedRegionIds((s) => toggleInSet(s, region.id))}
                                  />
                                )}
                                {region.thu_tu_hien_thi ?? 0}
                              </label>
                            </td>
                            <td className="px-4 py-3 font-semibold text-main">
                              <button
                                type="button"
                                onClick={() => setExpandedRegionIds((s) => toggleInSet(s, region.id))}
                                className="flex items-center gap-2 text-left hover:text-primary cursor-pointer"
                              >
                                <i className={`fa-solid fa-chevron-right text-xs transition-transform ${isExpanded ? 'rotate-90 text-primary' : 'text-muted'}`} />
                                <span>{region.ten}</span>
                              </button>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <Badge variant="primary" size="sm">
                                {t('organizations.region.unitCount', { count: region.don_vi_count ?? subUnits.length })}
                              </Badge>
                            </td>
                            {showRegionRowActions && (
                              <td className="px-4 py-3 text-center">
                                <div className="flex items-center justify-center gap-1">
                                  {canExport && (
                                    <button
                                      type="button"
                                      title={t('organizations.actions.exportExcel')}
                                      onClick={() => exportDirectory({ regionId: String(region.id), unitId: '', search: '' })}
                                      className="p-1.5 text-secondary hover:text-success cursor-pointer"
                                    >
                                      <i className="fa-solid fa-file-excel" />
                                    </button>
                                  )}
                                  {can('change_donvi') && (
                                    <button
                                      type="button"
                                      title={t('organizations.actions.edit')}
                                      onClick={() => {
                                        setEditingRegion(region);
                                        setIsRegionModalOpen(true);
                                      }}
                                      className="p-1.5 text-secondary hover:text-primary cursor-pointer"
                                    >
                                      <i className="fa-solid fa-pen-to-square" />
                                    </button>
                                  )}
                                  {can('delete_donvi') && (
                                    <button
                                      type="button"
                                      title={t('organizations.actions.delete')}
                                      onClick={() => {
                                        setDeletingRegion(region);
                                        setRegionDeleteErrorKey(null);
                                      }}
                                      className="p-1.5 text-secondary hover:text-danger cursor-pointer"
                                    >
                                      <i className="fa-solid fa-trash-can" />
                                    </button>
                                  )}
                                </div>
                              </td>
                            )}
                          </tr>
                          {isExpanded && (
                            <tr className="bg-surface-elevated/60">
                              <td colSpan={showRegionRowActions ? 4 : 3} className="px-8 py-3">
                                {subUnits.length === 0 ? (
                                  <span className="text-xs text-muted">{t('organizations.table.empty')}</span>
                                ) : (
                                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                                    {subUnits.map((u) => (
                                      <div key={u.id} className="px-3 py-2 rounded-xl bg-surface border border-border text-xs flex items-center justify-between gap-2">
                                        <span className="font-semibold text-main truncate">#{u.stt_uu_tien} {u.ten}</span>
                                        {!u.is_public && <Badge variant="warning" size="sm">{t('organizations.table.internal')}</Badge>}
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {totalRegionPages > 1 && (
              <div className="flex items-center justify-between px-6 py-3 border-t border-border bg-surface-elevated text-xs">
                <span className="text-secondary">
                  {t('organizations.table.paginationInfo', {
                    from: (regionPage - 1) * PAGE_SIZE + 1,
                    to: Math.min(regionPage * PAGE_SIZE, regionsTotal),
                    total: regionsTotal,
                  })}
                </span>
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="secondary" disabled={regionPage <= 1} onClick={() => setRegionPage((p) => p - 1)}>
                    <i className="fa-solid fa-chevron-left" />
                  </Button>
                  <span className="font-bold text-main">{regionPage} / {totalRegionPages}</span>
                  <Button size="sm" variant="secondary" disabled={regionPage >= totalRegionPages} onClick={() => setRegionPage((p) => p + 1)}>
                    <i className="fa-solid fa-chevron-right" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <Select
              value={selectedRegionId}
              onChange={(val) => {
                setSelectedRegionId(val);
                setSelectedUnitId('');
                setCurrentPage(1);
              }}
              placeholder={t('organizations.actions.filterRegionAll')}
              leftIcon="fa-layer-group"
              clearable
              options={[
                { value: '', label: t('organizations.actions.filterRegionAll') },
                ...dropdownRegions.map((r) => ({ value: String(r.id), label: r.ten })),
              ]}
            />
            <Select
              value={selectedUnitId}
              onChange={(val) => {
                setSelectedUnitId(val);
                setCurrentPage(1);
              }}
              placeholder={
                selectedRegionId
                  ? t('organizations.actions.filterUnitAll')
                  : t('organizations.actions.filterUnitSelectRegionFirst')
              }
              leftIcon="fa-building"
              clearable
              disabled={!selectedRegionId}
              searchable={dropdownUnits.length > 7}
              options={[
                { value: '', label: t('organizations.actions.filterUnitAll') },
                ...dropdownUnits.map((u) => ({ value: String(u.id), label: u.ten })),
              ]}
            />
            <div className="md:col-span-2 relative">
              <i className="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-muted text-sm" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder={t('organizations.actions.searchPlaceholder')}
                className="w-full pl-10 pr-3.5 py-2 text-sm text-main"
              />
            </div>
          </div>

          <div className="bg-surface border border-border rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead className="bg-surface-elevated text-secondary text-xs uppercase font-bold border-b border-border">
                  <tr>
                    <th className="px-4 py-3 text-center w-20">{t('organizations.table.priority')}</th>
                    <th className="px-4 py-3">{t('organizations.table.unitName')}</th>
                    <th className="px-4 py-3">{t('organizations.table.parentRegion')}</th>
                    <th className="px-4 py-3">{t('organizations.table.phone')}</th>
                    <th className="px-4 py-3">{t('organizations.table.email')}</th>
                    <th className="px-4 py-3 text-center">{t('organizations.table.status')}</th>
                    {showRowActions && <th className="px-4 py-3 text-center w-28">{t('organizations.table.actions')}</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {isLoading ? (
                    <tr>
                      <td colSpan={showRowActions ? 7 : 6} className="text-center py-12 text-secondary">
                        <i className="fa-solid fa-spinner fa-spin text-primary mr-2" />
                        {t('organizations.table.loading')}
                      </td>
                    </tr>
                  ) : shownUnits.length === 0 ? (
                    <tr>
                      <td colSpan={showRowActions ? 7 : 6} className="text-center py-12 text-secondary">
                        {t('organizations.table.empty')}
                      </td>
                    </tr>
                  ) : (
                    shownUnits.map((unit) => (
                      <tr
                        key={unit.id}
                        className={`hover:bg-surface-hover transition-colors ${
                          !unit.is_public ? 'bg-warning-subtle/30 border-l-4 border-l-warning' : ''
                        }`}
                      >
                        <td className="px-4 py-3 text-center font-bold text-main">
                          <label className="inline-flex items-center gap-2 cursor-pointer">
                            {canExport && (
                              <input
                                type="checkbox"
                                aria-label={t('organizations.actions.selectUnit', { name: unit.ten })}
                                checked={pickedUnitIds.has(unit.id)}
                                onChange={() => setPickedUnitIds((s) => toggleInSet(s, unit.id))}
                              />
                            )}
                            {unit.stt_uu_tien}
                          </label>
                        </td>
                        <td className="px-4 py-3 font-semibold text-main">
                          <div>{unit.ten}</div>
                          {unit.dia_chi && <div className="text-xs text-secondary font-normal mt-0.5">{unit.dia_chi}</div>}
                        </td>
                        <td className="px-4 py-3 text-secondary">{unit.khoi_ten || '—'}</td>
                        <td className="px-4 py-3 text-secondary font-mono text-xs">{unit.dien_thoai || '—'}</td>
                        <td className="px-4 py-3 text-secondary text-xs">{unit.email || '—'}</td>
                        <td className="px-4 py-3 text-center">
                          <Badge variant={unit.is_public ? 'success' : 'warning'} size="sm">
                            {unit.is_public ? t('organizations.table.public') : t('organizations.table.internal')}
                          </Badge>
                        </td>
                        {showRowActions && (
                          <td className="px-4 py-3 text-center">
                            <div className="flex items-center justify-center gap-1">
                              {can('change_donvi') && (
                                <button
                                  type="button"
                                  title={t('organizations.actions.edit')}
                                  onClick={() => {
                                    setEditingUnit(unit);
                                    setIsUnitModalOpen(true);
                                  }}
                                  className="p-1.5 text-secondary hover:text-primary cursor-pointer"
                                >
                                  <i className="fa-solid fa-pen-to-square" />
                                </button>
                              )}
                              {can('delete_donvi') && (
                                <button
                                  type="button"
                                  title={t('organizations.actions.delete')}
                                  onClick={() => {
                                    setDeletingUnit(unit);
                                    setUnitDeleteErrorKey(null);
                                  }}
                                  className="p-1.5 text-secondary hover:text-danger cursor-pointer"
                                >
                                  <i className="fa-solid fa-trash-can" />
                                </button>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {totalUnitPages > 1 && (
              <div className="flex items-center justify-between px-6 py-3 border-t border-border bg-surface-elevated text-xs">
                <span className="text-secondary">
                  {t('organizations.table.paginationInfo', {
                    from: (currentPage - 1) * PAGE_SIZE + 1,
                    to: Math.min(currentPage * PAGE_SIZE, shownTotal),
                    total: shownTotal,
                  })}
                </span>
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="secondary" disabled={currentPage <= 1} onClick={() => setCurrentPage((p) => p - 1)}>
                    <i className="fa-solid fa-chevron-left" />
                  </Button>
                  <span className="font-bold text-main">{currentPage} / {totalUnitPages}</span>
                  <Button size="sm" variant="secondary" disabled={currentPage >= totalUnitPages} onClick={() => setCurrentPage((p) => p + 1)}>
                    <i className="fa-solid fa-chevron-right" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <RegionModal
        key={`${editingRegion?.id ?? 'new-reg'}-${isRegionModalOpen ? 'open' : 'closed'}`}
        isOpen={isRegionModalOpen}
        onClose={() => setIsRegionModalOpen(false)}
        onSubmit={handleSaveRegion}
        initialData={editingRegion}
        isLoading={isSubmittingRegion}
      />

      <UnitModal
        key={`${editingUnit?.id ?? 'new-unit'}-${isUnitModalOpen ? 'open' : 'closed'}`}
        isOpen={isUnitModalOpen}
        onClose={() => setIsUnitModalOpen(false)}
        onSubmit={handleSaveUnit}
        initialData={editingUnit}
        regions={dropdownRegions}
        isLoading={isSubmittingUnit}
      />

      <DeleteConfirmModal
        isOpen={!!deletingRegion}
        onClose={() => {
          setDeletingRegion(null);
          setRegionDeleteErrorKey(null);
        }}
        onConfirm={handleConfirmDeleteRegion}
        titleKey="organizations.region.deleteConfirmTitle"
        descKey="organizations.region.deleteConfirmDesc"
        name={deletingRegion?.ten}
        errorKey={regionDeleteErrorKey}
        isLoading={isDeletingRegion}
      />

      <DeleteConfirmModal
        isOpen={!!deletingUnit}
        onClose={() => {
          setDeletingUnit(null);
          setUnitDeleteErrorKey(null);
        }}
        onConfirm={handleConfirmDeleteUnit}
        titleKey="organizations.unit.deleteConfirmTitle"
        descKey="organizations.unit.deleteConfirmDesc"
        name={deletingUnit?.ten}
        errorKey={unitDeleteErrorKey}
        isLoading={isDeletingUnit}
      />
    </div>
  );
}
