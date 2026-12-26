import { useEffect, useMemo, useState } from 'react';
import { Layout } from '../components/layout/Layout';
import { PageHero, heroPrimaryAction, pageSurfaceClass } from '../components/layout/PageHero';
import { AppIcon } from '../components/icons/AppIcon';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { LoadingOverlay } from '../components/common/LoadingOverlay';
import { steelCustomerService, type SteelCustomer } from '../services/steelCustomer.service';
import { PencilIcon, TrashIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { PlusIcon } from '@heroicons/react/24/solid';

const fieldClass =
  'mt-1.5 min-h-11 w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 text-base text-slate-800 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:focus:ring-blue-900/40 sm:text-sm';

export const SteelCustomerPage = () => {
  const [customers, setCustomers] = useState<SteelCustomer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<SteelCustomer | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [isActive, setIsActive] = useState(true);

  const loadCustomers = async () => {
    setIsLoading(true);
    setError(null);
    try {
      setCustomers(await steelCustomerService.list());
    } catch (err: any) {
      setError(err.response?.data?.message || 'Không tải được danh sách khách');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers();
  }, []);

  const visibleCustomers = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    if (!keyword) return customers;
    return customers.filter((customer) =>
      `${customer.name} ${customer.phone || ''} ${customer.note || ''}`.toLowerCase().includes(keyword)
    );
  }, [customers, search]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setPhone('');
    setNote('');
    setIsActive(true);
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (customer: SteelCustomer) => {
    setEditing(customer);
    setName(customer.name);
    setPhone(customer.phone || '');
    setNote(customer.note || '');
    setIsActive(customer.isActive);
    setFormError(null);
    setFormOpen(true);
  };

  const submitForm = async () => {
    setFormError(null);
    if (!name.trim()) {
      setFormError('Nhập tên khách');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        phone: phone.trim() || undefined,
        note: note.trim() || undefined,
        isActive,
      };
      if (editing) {
        await steelCustomerService.update(editing.id, payload);
      } else {
        await steelCustomerService.create(payload);
      }
      setFormOpen(false);
      await loadCustomers();
    } catch (err: any) {
      setFormError(err.response?.data?.message || 'Không lưu được khách');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (customer: SteelCustomer) => {
    if (!window.confirm(`Xóa khách ${customer.name}?`)) return;
    try {
      await steelCustomerService.remove(customer.id);
      await loadCustomers();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Không xóa được khách');
    }
  };

  return (
    <Layout>
      <div className="pt-2 lg:pt-6">
        <PageHero
          crumbs={[
            { label: 'Trang chủ', to: '/dashboard' },
            { label: 'Xưởng sắt' },
            { label: 'Khách' },
          ]}
          eyebrow="Xưởng sắt"
          title="Khách"
          description="Danh sách khách ngoài. Khi thêm sản phẩm khách ngoài, chọn tên khách từ đây."
          icon={<AppIcon name="customer" className="h-10 w-10" />}
          actions={
            <button type="button" onClick={openCreate} className={heroPrimaryAction}>
              <PlusIcon className="h-5 w-5" />
              Thêm khách
            </button>
          }
        />

        <div className={`mb-4 p-4 ${pageSurfaceClass}`}>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
            Tìm khách
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Tên, số điện thoại hoặc ghi chú"
              className={fieldClass}
            />
          </label>
        </div>

        {error && <ErrorMessage message={error} />}

        <LoadingOverlay isLoading={isLoading}>
          {visibleCustomers.length === 0 && !isLoading ? (
            <div className={`${pageSurfaceClass} px-4 py-8 text-center`}>
              <p className="text-base font-semibold text-slate-900 dark:text-slate-100">Chưa có khách</p>
              <p className="mt-2 text-sm text-slate-500">Thêm khách trước khi gán vào sản phẩm khách ngoài.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {visibleCustomers.map((customer) => (
                <article key={customer.id} className={`${pageSurfaceClass} p-4`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{customer.name}</h2>
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                            customer.isActive
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                              : 'bg-slate-100 text-slate-500 dark:bg-slate-800'
                          }`}
                        >
                          {customer.isActive ? 'Đang dùng' : 'Ngưng dùng'}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{customer.phone || 'Chưa có số điện thoại'}</p>
                      <p className="mt-1 text-sm text-slate-500">{customer.note || 'Chưa có ghi chú'}</p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(customer)}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        aria-label={`Sửa ${customer.name}`}
                      >
                        <PencilIcon className="h-5 w-5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(customer)}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-950/40"
                        aria-label={`Xóa ${customer.name}`}
                      >
                        <TrashIcon className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </LoadingOverlay>
      </div>

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4">
          <div className="max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white p-4 dark:bg-slate-900 sm:max-w-lg sm:rounded-3xl">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                {editing ? 'Sửa khách' : 'Thêm khách'}
              </h2>
              <button type="button" onClick={() => setFormOpen(false)} aria-label="Đóng">
                <XMarkIcon className="h-6 w-6 text-slate-500" />
              </button>
            </div>
            {formError && <p className="mb-3 rounded-2xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{formError}</p>}
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              Tên khách
              <input value={name} onChange={(event) => setName(event.target.value)} className={fieldClass} />
            </label>
            <label className="mt-3 block text-sm font-medium text-slate-700 dark:text-slate-200">
              Số điện thoại
              <input value={phone} onChange={(event) => setPhone(event.target.value)} className={fieldClass} />
            </label>
            <label className="mt-3 block text-sm font-medium text-slate-700 dark:text-slate-200">
              Ghi chú
              <textarea
                value={note}
                onChange={(event) => setNote(event.target.value)}
                rows={3}
                className={`${fieldClass} py-3`}
              />
            </label>
            {editing && (
              <label className="mt-3 flex min-h-12 items-center gap-3 text-sm font-medium text-slate-700 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(event) => setIsActive(event.target.checked)}
                  className="h-5 w-5 rounded border-slate-300"
                />
                Đang dùng
              </label>
            )}
            <button
              type="button"
              onClick={submitForm}
              disabled={saving}
              className="mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-2xl bg-blue-600 text-sm font-semibold text-white disabled:opacity-60"
            >
              {saving ? 'Đang lưu...' : 'Lưu khách'}
            </button>
          </div>
        </div>
      )}
    </Layout>
  );
};
