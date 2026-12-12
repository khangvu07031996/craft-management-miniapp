import { useEffect, useMemo, useState } from 'react';
import { Layout } from '../components/layout/Layout';
import { PageHero, heroPrimaryAction } from '../components/layout/PageHero';
import { AppIcon } from '../components/icons/AppIcon';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { LoadingOverlay } from '../components/common/LoadingOverlay';
import { MaterialIcon, MATERIAL_THEME } from '../components/materials/MaterialIcon';
import { InvoiceMediaPanel } from '../components/materials/InvoiceMediaPanel';
import {
  ProductPhotoPicker,
  type PendingProductPhoto,
} from '../components/work/ProductPhotoPicker';
import {
  MATERIAL_OPTIONS,
  MATERIAL_VARIANTS,
  materialService,
  materialVariantLabel,
  type MaterialIntake,
  type MaterialType,
} from '../services/material.service';
import { mediaService, type MediaAsset } from '../services/media.service';
import {
  CalendarDaysIcon,
  FunnelIcon,
  MagnifyingGlassIcon,
  PencilIcon,
  PhotoIcon,
  TrashIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import { PlusIcon } from '@heroicons/react/24/solid';

const today = () => {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
};

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);

const formatQuantity = (value: number) =>
  value.toLocaleString('vi-VN', { maximumFractionDigits: 3 });

const formatDate = (value: string) => {
  const [year, month, day] = value.split('-');
  if (!year || !month || !day) return value;
  return `${day}/${month}/${year}`;
};

const emptyForm = () => ({
  materialType: 'steel' as MaterialType,
  variant: '',
  customVariant: '',
  quantity: '',
  unitPrice: '',
  supplier: '',
  intakeDate: today(),
  note: '',
});

const variantChoices = (materialType: MaterialType) => MATERIAL_VARIANTS[materialType] || [];

const resolvedVariant = (form: { materialType: MaterialType; variant: string; customVariant: string }) => {
  if (variantChoices(form.materialType).length === 0) return '';
  return form.variant === 'Khác' ? form.customVariant.trim() : form.variant;
};

const fieldClass =
  'mt-1.5 min-h-11 w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 text-base text-slate-800 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:focus:ring-blue-900/40 sm:text-sm';

export const MaterialIntakePage = () => {
  const [items, setItems] = useState<MaterialIntake[]>([]);
  const [visibleItems, setVisibleItems] = useState<MaterialIntake[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterType, setFilterType] = useState('');
  const [filterVariant, setFilterVariant] = useState('');
  const [filterSupplier, setFilterSupplier] = useState('');
  const [filterFrom, setFilterFrom] = useState('');
  const [filterTo, setFilterTo] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editing, setEditing] = useState<MaterialIntake | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [pendingPhotos, setPendingPhotos] = useState<PendingProductPhoto[]>([]);
  const [existingPhotos, setExistingPhotos] = useState<MediaAsset[]>([]);
  const [photoError, setPhotoError] = useState('');
  const [detail, setDetail] = useState<MaterialIntake | null>(null);
  const [detailPhotos, setDetailPhotos] = useState<MediaAsset[]>([]);
  const [photosLoading, setPhotosLoading] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [galleryItem, setGalleryItem] = useState<MaterialIntake | null>(null);

  const selectedUnit = MATERIAL_OPTIONS.find((option) => option.value === form.materialType)?.unitLabel || '';
  const previewTotal = (Number(form.quantity) || 0) * (Number(form.unitPrice) || 0);
  const activeFilterCount = [filterSupplier, filterFrom, filterTo].filter(Boolean).length;

  const loadItems = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await materialService.list({
        supplier: filterSupplier || undefined,
        from: filterFrom || undefined,
        to: filterTo || undefined,
      });
      setItems(data);
      setVisibleItems(filterType ? data.filter((item) => item.materialType === filterType) : data);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Không tải được sổ nhập nguyên liệu');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadItems();
  }, [filterSupplier, filterFrom, filterTo]);

  useEffect(() => {
    setVisibleItems(
      items.filter((item) => {
        if (filterType && item.materialType !== filterType) return false;
        if (filterVariant && item.variant !== filterVariant) return false;
        return true;
      })
    );
  }, [filterType, filterVariant, items]);

  const filterVariantOptions = useMemo(() => {
    if (!filterType) return [];
    const presets = variantChoices(filterType as MaterialType);
    if (presets.length === 0) return [];
    const extras = items
      .filter((item) => item.materialType === filterType && item.variant && !presets.includes(item.variant))
      .map((item) => item.variant as string);
    return [...presets, ...Array.from(new Set(extras))];
  }, [filterType, items]);

  const summary = useMemo(() => {
    return MATERIAL_OPTIONS.map((option) => {
      const rows = items.filter((item) => item.materialType === option.value);
      return {
        ...option,
        quantity: rows.reduce((sum, item) => sum + item.quantity, 0),
        total: rows.reduce((sum, item) => sum + item.totalAmount, 0),
      };
    });
  }, [items]);

  const resetForm = () => {
    pendingPhotos.forEach((photo) => URL.revokeObjectURL(photo.previewUrl));
    setPendingPhotos([]);
    setExistingPhotos([]);
    setPhotoError('');
    setFormError('');
    setForm(emptyForm());
    setEditing(null);
    setIsFormOpen(false);
  };

  const openCreate = () => {
    resetForm();
    setIsFormOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openEdit = async (item: MaterialIntake) => {
    setEditing(item);
    const presets = variantChoices(item.materialType);
    const knownVariant = Boolean(item.variant && presets.includes(item.variant));
    setForm({
      materialType: item.materialType,
      variant: knownVariant ? item.variant || '' : item.variant ? 'Khác' : '',
      customVariant: knownVariant ? '' : item.variant || '',
      quantity: String(item.quantity),
      unitPrice: String(item.unitPrice),
      supplier: item.supplier,
      intakeDate: item.intakeDate,
      note: item.note || '',
    });
    setFormError('');
    setPhotoError('');
    setPendingPhotos([]);
    setIsFormOpen(true);
    try {
      setExistingPhotos(await mediaService.listByMaterialIntake(item.id));
    } catch {
      setExistingPhotos([]);
      setPhotoError('Không tải được ảnh hóa đơn đã lưu');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openDetail = async (item: MaterialIntake) => {
    setDetail(item);
    setGalleryOpen(false);
    setDetailPhotos([]);
    setPhotosLoading(true);
    try {
      setDetailPhotos(await mediaService.listByMaterialIntake(item.id));
    } catch {
      setDetailPhotos([]);
    } finally {
      setPhotosLoading(false);
    }
  };

  const refreshDetailPhotos = async () => {
    if (!detail) return;
    try {
      setDetailPhotos(await mediaService.listByMaterialIntake(detail.id));
    } catch {
      setDetailPhotos([]);
    }
    await loadItems();
  };

  const openGallery = (item: MaterialIntake) => {
    setGalleryItem(item);
    setGalleryOpen(true);
  };

  const closeGallery = () => {
    setGalleryOpen(false);
    setGalleryItem(null);
  };

  const refreshGallery = async () => {
    if (detail && galleryItem && detail.id === galleryItem.id) {
      await refreshDetailPhotos();
      return;
    }
    await loadItems();
  };

  const removeExistingPhoto = async (id: string) => {
    try {
      await mediaService.remove(id);
      setExistingPhotos((current) => current.filter((photo) => photo.id !== id));
    } catch (err: any) {
      setPhotoError(err?.response?.data?.message || 'Không xóa được ảnh hóa đơn');
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const quantity = Number(form.quantity);
    const unitPrice = Number(form.unitPrice);
    if (!form.supplier.trim()) {
      setFormError('Nhập nguồn cung cấp');
      return;
    }
    if (!Number.isFinite(quantity) || quantity <= 0) {
      setFormError('Số lượng phải lớn hơn 0');
      return;
    }
    if (!Number.isFinite(unitPrice) || unitPrice < 0) {
      setFormError('Giá nhập phải lớn hơn hoặc bằng 0');
      return;
    }
    if (!form.intakeDate) {
      setFormError('Chọn ngày nhập');
      return;
    }
    const variant = resolvedVariant(form);
    if (variantChoices(form.materialType).length > 0 && !variant) {
      setFormError(form.materialType === 'steel' ? 'Chọn loại sắt' : 'Chọn loại hóa chất');
      return;
    }

    setIsSaving(true);
    setFormError('');
    try {
      const payload = {
        materialType: form.materialType,
        variant: variant || undefined,
        quantity,
        unitPrice,
        supplier: form.supplier.trim(),
        intakeDate: form.intakeDate,
        note: form.note.trim() || undefined,
      };
      const saved = editing
        ? await materialService.update(editing.id, payload)
        : await materialService.create(payload);
      if (pendingPhotos.length > 0) {
        try {
          await mediaService.uploadMaterialInvoice(
            saved.id,
            pendingPhotos.map((photo) => photo.file)
          );
        } catch (err: any) {
          setFormError(err?.response?.data?.message || 'Đã lưu phiếu nhập nhưng chưa lưu được ảnh hóa đơn');
          await loadItems();
          setIsSaving(false);
          return;
        }
      }
      resetForm();
      await loadItems();
    } catch (err: any) {
      setFormError(err?.response?.data?.message || 'Không lưu được phiếu nhập');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (item: MaterialIntake) => {
    if (!window.confirm(`Xóa phiếu nhập ${item.materialLabel} từ ${item.supplier}?`)) return;
    try {
      await materialService.remove(item.id);
      if (detail?.id === item.id) setDetail(null);
      await loadItems();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Không xóa được phiếu nhập');
    }
  };

  const theme = MATERIAL_THEME[form.materialType];

  return (
    <Layout>
      <div className="pt-2 lg:pt-6">
        <PageHero
          crumbs={[{ label: 'Trang chủ', to: '/dashboard' }, { label: 'Nguyên liệu' }]}
          eyebrow="Kho xưởng"
          title="Sổ nhập nguyên liệu"
          description="Ghi lại nguồn nhập, số lượng, giá và ảnh hóa đơn cho từng loại."
          icon={<AppIcon name="materials" className="h-10 w-10" />}
          actions={
            <button type="button" onClick={openCreate} className={heroPrimaryAction}>
              <PlusIcon className="h-5 w-5" />
              Thêm phiếu nhập
            </button>
          }
        >
          <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
            {MATERIAL_OPTIONS.map((option) => (
              <span key={option.value} className="inline-flex flex-shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-white">
                <MaterialIcon type={option.value} className="h-5 w-5" />
                {option.label}
              </span>
            ))}
          </div>
        </PageHero>

        {isFormOpen && (
          <form
            onSubmit={handleSubmit}
            className="mb-5 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800 sm:p-6"
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                  {editing ? 'Sửa phiếu nhập' : 'Phiếu nhập mới'}
                </h2>
                <p className="mt-1 text-sm text-slate-500">Chọn loại, đơn vị sẽ tự đổi theo.</p>
              </div>
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-200"
                aria-label="Đóng form"
              >
                <XMarkIcon className="h-5 w-5" />
              </button>
            </div>
            {formError && <p className="mb-3 rounded-2xl bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {MATERIAL_OPTIONS.map((option) => {
                const active = form.materialType === option.value;
                const optionTheme = MATERIAL_THEME[option.value];
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => {
                      setFormError('');
                      setForm((current) => ({ ...current, materialType: option.value, variant: '', customVariant: '' }));
                    }}
                    className={`min-h-[92px] rounded-2xl border p-3 text-left transition ${
                      active
                        ? `border-transparent bg-gradient-to-br ${optionTheme.accent} text-white shadow-md`
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200'
                    }`}
                  >
                    <MaterialIcon type={option.value} className="h-8 w-8" />
                    <span className="mt-2 block text-sm font-semibold">{option.label}</span>
                    <span className={`block text-xs ${active ? 'text-white/80' : 'text-slate-500'}`}>{option.unitLabel}</span>
                  </button>
                );
              })}
            </div>

            {variantChoices(form.materialType).length > 0 && (
              <div className="mt-4">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{materialVariantLabel(form.materialType)}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {[...variantChoices(form.materialType), 'Khác'].map((choice) => {
                    const active = form.variant === choice;
                    return (
                      <button
                        key={choice}
                        type="button"
                        onClick={() => {
                          setFormError('');
                          setForm((current) => ({ ...current, variant: choice, customVariant: choice === 'Khác' ? current.customVariant : '' }));
                        }}
                        className={`min-h-11 rounded-2xl px-3 text-sm font-semibold ${
                          active
                            ? 'bg-blue-600 text-white'
                            : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200'
                        }`}
                      >
                        {choice}
                      </button>
                    );
                  })}
                </div>
                {form.variant === 'Khác' && (
                  <input
                    value={form.customVariant}
                    onChange={(event) => setForm((current) => ({ ...current, customVariant: event.target.value }))}
                    placeholder={form.materialType === 'steel' ? 'Ví dụ: Phi 8' : 'Ví dụ: Xút'}
                    maxLength={40}
                    className={fieldClass}
                  />
                )}
              </div>
            )}

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                Số lượng ({selectedUnit})
                <input
                  type="number"
                  min="0"
                  step="0.001"
                  inputMode="decimal"
                  value={form.quantity}
                  onChange={(event) => setForm((current) => ({ ...current, quantity: event.target.value }))}
                  className={fieldClass}
                />
              </label>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                Giá nhập / {selectedUnit}
                <input
                  type="number"
                  min="0"
                  step="1"
                  inputMode="decimal"
                  value={form.unitPrice}
                  onChange={(event) => setForm((current) => ({ ...current, unitPrice: event.target.value }))}
                  className={fieldClass}
                />
              </label>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                Nguồn cung cấp
                <input
                  value={form.supplier}
                  onChange={(event) => setForm((current) => ({ ...current, supplier: event.target.value }))}
                  placeholder="Tên nhà cung cấp hoặc nguồn nhập"
                  className={fieldClass}
                />
              </label>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                Ngày nhập
                <input
                  type="date"
                  value={form.intakeDate}
                  onChange={(event) => setForm((current) => ({ ...current, intakeDate: event.target.value }))}
                  className={fieldClass}
                />
              </label>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 sm:col-span-2">
                Ghi chú
                <input
                  value={form.note}
                  onChange={(event) => setForm((current) => ({ ...current, note: event.target.value }))}
                  placeholder="Không bắt buộc"
                  className={fieldClass}
                />
              </label>
            </div>

            <div className={`mt-4 flex items-center justify-between rounded-2xl px-4 py-3 ${theme.soft}`}>
              <div className="flex items-center gap-3">
                <MaterialIcon type={form.materialType} className="h-10 w-10" />
                <div>
                  <p className={`text-sm font-semibold ${theme.text}`}>
                    {theme.label}
                    {resolvedVariant(form) ? ` · ${resolvedVariant(form)}` : ''}
                  </p>
                  <p className="text-xs text-slate-500">{selectedUnit}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-500">Thành tiền</p>
                <p className="text-lg font-bold text-slate-900 dark:text-slate-100">{formatCurrency(previewTotal)}</p>
              </div>
            </div>

            <div className="mt-4">
              <ProductPhotoPicker
                title="Ảnh/Hóa đơn"
                optionalTight
                maxPhotos={5}
                limitMessage="Mỗi phiếu nhập lưu tối đa 5 ảnh hóa đơn"
                existing={existingPhotos}
                pending={pendingPhotos}
                disabled={isSaving}
                onPendingChange={setPendingPhotos}
                onRemoveExisting={editing ? removeExistingPhoto : undefined}
                error={photoError}
              />
            </div>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex min-h-12 flex-1 items-center justify-center rounded-2xl border border-slate-200 text-sm font-semibold text-slate-700 dark:border-slate-600 dark:text-slate-200"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex min-h-12 flex-1 items-center justify-center rounded-2xl bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {isSaving ? 'Đang lưu...' : 'Lưu phiếu nhập'}
              </button>
            </div>
          </form>
        )}

        <div className="mb-4 flex gap-3 overflow-x-auto pb-1 lg:grid lg:grid-cols-5 lg:overflow-visible">
          {summary.map((item) => {
            const itemTheme = MATERIAL_THEME[item.value];
            const active = filterType === item.value;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => {
                  setFilterType(active ? '' : item.value);
                  setFilterVariant('');
                }}
                className={`min-w-[148px] rounded-3xl border p-3 text-left transition lg:min-w-0 ${
                  active
                    ? `border-transparent bg-gradient-to-br ${itemTheme.accent} text-white shadow-md`
                    : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl ${active ? 'bg-white/20' : itemTheme.soft}`}>
                    <MaterialIcon type={item.value} className="h-7 w-7" />
                  </span>
                  <span className={`text-xs font-medium ${active ? 'text-white/80' : 'text-slate-400'}`}>{item.unitLabel}</span>
                </div>
                <p className={`mt-3 text-sm font-semibold ${active ? 'text-white' : 'text-slate-900 dark:text-slate-100'}`}>{item.label}</p>
                <p className={`text-lg font-bold ${active ? 'text-white' : 'text-slate-800 dark:text-slate-100'}`}>
                  {formatQuantity(item.quantity)}
                </p>
                <p className={`text-xs ${active ? 'text-white/80' : 'text-slate-500'}`}>{formatCurrency(item.total)}</p>
              </button>
            );
          })}
        </div>

        {filterVariantOptions.length > 0 && (
          <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setFilterVariant('')}
              className={`min-h-11 flex-shrink-0 rounded-2xl px-3 text-sm font-semibold ${
                filterVariant === ''
                  ? 'bg-blue-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              Tất cả
            </button>
            {filterVariantOptions.map((variant) => (
              <button
                key={variant}
                type="button"
                onClick={() => setFilterVariant(filterVariant === variant ? '' : variant)}
                className={`min-h-11 flex-shrink-0 rounded-2xl px-3 text-sm font-semibold ${
                  filterVariant === variant
                    ? 'bg-blue-600 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200'
                }`}
              >
                {variant}
              </button>
            ))}
          </div>
        )}

        <div className="mb-4 rounded-3xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-700 dark:bg-slate-800 sm:p-4">
          <button
            type="button"
            className="mb-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 text-sm font-semibold text-slate-700 md:hidden dark:border-slate-600 dark:text-slate-200"
            onClick={() => setFiltersOpen((open) => !open)}
          >
            <FunnelIcon className="h-4 w-4" />
            {filtersOpen ? 'Ẩn bộ lọc' : 'Bộ lọc'}
            {activeFilterCount > 0 && (
              <span className="rounded-full bg-blue-600 px-2 py-0.5 text-xs text-white">{activeFilterCount}</span>
            )}
          </button>
          <div className={`grid grid-cols-1 gap-3 md:grid-cols-3 ${filtersOpen ? '' : 'hidden md:grid'}`}>
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <MagnifyingGlassIcon className="h-4 w-4" />
                Nguồn cung cấp
              </span>
              <input
                value={filterSupplier}
                onChange={(event) => setFilterSupplier(event.target.value)}
                placeholder="Tìm nguồn nhập..."
                className={fieldClass}
              />
            </label>
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <CalendarDaysIcon className="h-4 w-4" />
                Từ ngày
              </span>
              <input
                type="date"
                value={filterFrom}
                onChange={(event) => setFilterFrom(event.target.value)}
                className={fieldClass}
              />
            </label>
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <CalendarDaysIcon className="h-4 w-4" />
                Đến ngày
              </span>
              <input
                type="date"
                value={filterTo}
                onChange={(event) => setFilterTo(event.target.value)}
                className={fieldClass}
              />
            </label>
          </div>
        </div>

        {error && <ErrorMessage message={error} className="mb-4" />}

        <LoadingOverlay isLoading={isLoading}>
          {visibleItems.length === 0 && !isLoading ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center dark:border-slate-600 dark:bg-slate-800">
              <div className="mb-4 flex justify-center gap-2">
                {MATERIAL_OPTIONS.map((option) => (
                  <span key={option.value} className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl ${MATERIAL_THEME[option.value].soft}`}>
                    <MaterialIcon type={option.value} className="h-7 w-7" />
                  </span>
                ))}
              </div>
              <p className="text-base font-semibold text-slate-800 dark:text-slate-100">
                {items.length === 0 ? 'Chưa có phiếu nhập' : 'Không có phiếu khớp bộ lọc'}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                {items.length === 0 ? 'Thêm phiếu đầu tiên để bắt đầu sổ nguyên liệu.' : 'Chọn lại loại hoặc khoảng ngày để xem phiếu khác.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {visibleItems.map((item) => {
                const itemTheme = MATERIAL_THEME[item.materialType];
                return (
                  <article
                    key={item.id}
                    className="rounded-3xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-700 dark:bg-slate-800 sm:p-4"
                  >
                    <div className="flex items-start gap-3">
                      <span className={`inline-flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-2xl ${itemTheme.soft}`}>
                        <MaterialIcon type={item.materialType} className="h-9 w-9" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 dark:text-slate-100">
                              {item.materialLabel}
                              {item.variant ? ` · ${item.variant}` : ''}
                            </p>
                            <p className="truncate text-sm text-slate-500">{item.supplier}</p>
                          </div>
                          <p className="whitespace-nowrap text-sm text-slate-500">{formatDate(item.intakeDate)}</p>
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${itemTheme.soft} ${itemTheme.text}`}>
                            {formatQuantity(item.quantity)} {item.unitLabel}
                          </span>
                          <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                            {formatCurrency(item.unitPrice)}/{item.unitLabel}
                          </span>
                          <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                            {formatCurrency(item.totalAmount)}
                          </span>
                          {item.photoCount > 0 ? (
                            <button
                              type="button"
                              onClick={() => openGallery(item)}
                              className="inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-xs font-medium text-blue-700"
                              aria-label={`Xem ${item.photoCount} ảnh của phiếu ${item.supplier}`}
                            >
                              <PhotoIcon className="h-4 w-4" />
                              {item.photoCount} ảnh
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400">Chưa có hóa đơn</span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => void openDetail(item)}
                        className="inline-flex min-h-11 items-center justify-center rounded-2xl bg-blue-50 text-sm font-semibold text-blue-700 dark:bg-blue-950/40 dark:text-blue-200"
                      >
                        Chi tiết
                      </button>
                      <button
                        type="button"
                        onClick={() => void openEdit(item)}
                        className="inline-flex min-h-11 items-center justify-center gap-1 rounded-2xl border border-slate-200 text-sm font-semibold text-slate-700 dark:border-slate-600 dark:text-slate-200"
                      >
                        <PencilIcon className="h-4 w-4" />
                        Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(item)}
                        className="inline-flex min-h-11 items-center justify-center gap-1 rounded-2xl bg-red-50 text-sm font-semibold text-red-700 dark:bg-red-950/30 dark:text-red-200"
                      >
                        <TrashIcon className="h-4 w-4" />
                        Xóa
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </LoadingOverlay>

        {detail && (
          <div className="fixed inset-0 z-40 flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-4">
            <div className="max-h-[90vh] w-full overflow-y-auto rounded-t-3xl bg-white dark:bg-slate-800 sm:max-w-lg sm:rounded-3xl">
              <div className={`bg-gradient-to-br ${MATERIAL_THEME[detail.materialType].accent} px-4 py-5 text-white`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-white/20">
                      <MaterialIcon type={detail.materialType} className="h-9 w-9" />
                    </span>
                    <div>
                      <h2 className="text-lg font-semibold">{detail.materialLabel}</h2>
                      <p className="text-sm text-white/80">{detail.supplier}</p>
                    </div>
                  </div>
                  <button type="button" onClick={() => { closeGallery(); setDetail(null); }} className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/15" aria-label="Đóng">
                    <XMarkIcon className="h-5 w-5" />
                  </button>
                </div>
              </div>
              <div className="p-4">
                <button
                  type="button"
                  onClick={() => openGallery(detail)}
                  className="mb-4 flex w-full items-center gap-3 rounded-3xl bg-slate-50 p-3 text-left dark:bg-slate-900"
                  aria-label="Ảnh hóa đơn"
                >
                  <span className="h-24 w-24 flex-shrink-0 overflow-hidden rounded-2xl bg-slate-200 dark:bg-slate-700">
                    {photosLoading ? (
                      <span className="flex h-full w-full items-center justify-center text-xs text-slate-500">Đang tải</span>
                    ) : detailPhotos[0] ? (
                      <img src={detailPhotos[0].publicUrl} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-slate-400">
                        <PhotoIcon className="h-8 w-8" />
                      </span>
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-slate-900 dark:text-slate-100">Ảnh hóa đơn</span>
                    <span className="mt-1 block text-sm text-slate-500">
                      {photosLoading ? 'Đang tải ảnh...' : detailPhotos.length > 0 ? `${detailPhotos.length} ảnh, bấm để xem` : 'Chưa có ảnh hóa đơn'}
                    </span>
                  </span>
                </button>
                <dl className="space-y-3 text-sm">
                  {variantChoices(detail.materialType).length > 0 && (
                    <div className="flex justify-between gap-3"><dt className="text-slate-500">{materialVariantLabel(detail.materialType)}</dt><dd className="font-medium">{detail.variant || 'Chưa ghi'}</dd></div>
                  )}
                  <div className="flex justify-between gap-3"><dt className="text-slate-500">Ngày nhập</dt><dd className="font-medium">{formatDate(detail.intakeDate)}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-slate-500">Số lượng</dt><dd className="font-medium">{formatQuantity(detail.quantity)} {detail.unitLabel}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-slate-500">Giá nhập</dt><dd className="font-medium">{formatCurrency(detail.unitPrice)}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-slate-500">Thành tiền</dt><dd className="font-semibold">{formatCurrency(detail.totalAmount)}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-slate-500">Người lưu</dt><dd className="font-medium">{detail.createdByName || '-'}</dd></div>
                  {detail.note && <div className="flex justify-between gap-3"><dt className="text-slate-500">Ghi chú</dt><dd className="text-right font-medium">{detail.note}</dd></div>}
                </dl>
              </div>
            </div>
          </div>
        )}

        {galleryItem && galleryOpen && (
          <InvoiceMediaPanel
            materialIntakeId={galleryItem.id}
            title="Ảnh hóa đơn"
            subtitle={`${galleryItem.materialLabel} · ${galleryItem.supplier}`}
            onClose={closeGallery}
            onChanged={() => void refreshGallery()}
          />
        )}
      </div>
    </Layout>
  );
};
