import { useEffect, useMemo, useState } from 'react';
import { Layout } from '../components/layout/Layout';
import { PageHero, heroPrimaryAction, pageSurfaceClass } from '../components/layout/PageHero';
import { AppIcon } from '../components/icons/AppIcon';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { LoadingOverlay } from '../components/common/LoadingOverlay';
import { dealerService, type Dealer } from '../services/dealer.service';
import { PencilIcon, TrashIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { PlusIcon } from '@heroicons/react/24/solid';

const fieldClass =
  'mt-1.5 min-h-11 w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 text-base text-slate-800 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:focus:ring-blue-900/40 sm:text-sm';

export const DealerPage = () => {
  const [dealers, setDealers] = useState<Dealer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Dealer | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [isActive, setIsActive] = useState(true);

  const loadDealers = async () => {
    setIsLoading(true);
    setError(null);
    try {
      setDealers(await dealerService.list());
    } catch (err: any) {
      setError(err.response?.data?.message || 'Không tải được danh sách đại lý');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDealers();
  }, []);

  const visibleDealers = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    if (!keyword) return dealers;
    return dealers.filter((dealer) =>
      `${dealer.name} ${dealer.phone || ''} ${dealer.address || ''}`.toLowerCase().includes(keyword)
    );
  }, [dealers, search]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setPhone('');
    setAddress('');
    setIsActive(true);
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (dealer: Dealer) => {
    setEditing(dealer);
    setName(dealer.name);
    setPhone(dealer.phone || '');
    setAddress(dealer.address || '');
    setIsActive(dealer.isActive);
    setFormError(null);
    setFormOpen(true);
  };

  const submitForm = async () => {
    setFormError(null);
    if (!name.trim()) {
      setFormError('Nhập tên đại lý');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        phone: phone.trim() || undefined,
        address: address.trim() || undefined,
        isActive,
      };
      if (editing) {
        await dealerService.update(editing.id, payload);
      } else {
        await dealerService.create(payload);
      }
      setFormOpen(false);
      await loadDealers();
    } catch (err: any) {
      setFormError(err.response?.data?.message || 'Không lưu được đại lý');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (dealer: Dealer) => {
    if (!window.confirm(`Xóa đại lý ${dealer.name}?`)) return;
    try {
      await dealerService.remove(dealer.id);
      await loadDealers();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Không xóa được đại lý');
    }
  };

  return (
    <Layout>
      <div className="pt-2 lg:pt-6">
        <PageHero
          crumbs={[
            { label: 'Trang chủ', to: '/dashboard' },
            { label: 'Xưởng thủ công' },
            { label: 'Đại lý' },
          ]}
          eyebrow="Xưởng thủ công"
          title="Đại lý"
          description="Danh sách đại lý nhận khung để thủ công. Khi xuất hàng, thu hóa chọn đại lý đã lưu ở đây."
          icon={<AppIcon name="dealer" className="h-10 w-10" />}
          actions={
            <button type="button" onClick={openCreate} className={heroPrimaryAction}>
              <PlusIcon className="h-5 w-5" />
              Thêm đại lý
            </button>
          }
        />

        <div className={`mb-4 p-4 ${pageSurfaceClass}`}>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
            Tìm đại lý
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Tên, số điện thoại hoặc địa chỉ"
              className={fieldClass}
            />
          </label>
        </div>

        {error && <ErrorMessage message={error} />}

        <LoadingOverlay isLoading={isLoading}>
          {visibleDealers.length === 0 && !isLoading ? (
            <div className={`${pageSurfaceClass} px-4 py-8 text-center`}>
              <p className="text-base font-semibold text-slate-900 dark:text-slate-100">Chưa có đại lý</p>
              <p className="mt-2 text-sm text-slate-500">Thêm đại lý trước khi xuất khung sang xưởng thủ công.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {visibleDealers.map((dealer) => (
                <article key={dealer.id} className={`${pageSurfaceClass} p-4`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{dealer.name}</h2>
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                            dealer.isActive
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                              : 'bg-slate-100 text-slate-500 dark:bg-slate-800'
                          }`}
                        >
                          {dealer.isActive ? 'Đang dùng' : 'Ngưng dùng'}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{dealer.phone || 'Chưa có số điện thoại'}</p>
                      <p className="mt-1 text-sm text-slate-500">{dealer.address || 'Chưa có địa chỉ'}</p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(dealer)}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        aria-label={`Sửa ${dealer.name}`}
                      >
                        <PencilIcon className="h-5 w-5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(dealer)}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-950/40"
                        aria-label={`Xóa ${dealer.name}`}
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
                {editing ? 'Sửa đại lý' : 'Thêm đại lý'}
              </h2>
              <button type="button" onClick={() => setFormOpen(false)} aria-label="Đóng">
                <XMarkIcon className="h-6 w-6 text-slate-500" />
              </button>
            </div>
            {formError && <p className="mb-3 rounded-2xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{formError}</p>}
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              Tên đại lý
              <input value={name} onChange={(event) => setName(event.target.value)} className={fieldClass} />
            </label>
            <label className="mt-3 block text-sm font-medium text-slate-700 dark:text-slate-200">
              Số điện thoại
              <input value={phone} onChange={(event) => setPhone(event.target.value)} className={fieldClass} />
            </label>
            <label className="mt-3 block text-sm font-medium text-slate-700 dark:text-slate-200">
              Địa chỉ
              <textarea
                value={address}
                onChange={(event) => setAddress(event.target.value)}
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
              {saving ? 'Đang lưu...' : 'Lưu đại lý'}
            </button>
          </div>
        </div>
      )}
    </Layout>
  );
};
