import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { deleteWorkItem } from '../store/slices/workSlice';
import { Layout } from '../components/layout/Layout';
import { PageHero, heroPrimaryAction, heroSecondaryAction, pageSurfaceClass } from '../components/layout/PageHero';
import { AppIcon } from '../components/icons/AppIcon';
import { WorkItemForm } from '../components/work/WorkItemForm';
import { WorkItemDeleteConfirm } from '../components/work/WorkItemDeleteConfirm';
import { WorkItemSuccessModal } from '../components/work/WorkItemSuccessModal';
import { WorkItemRecordsModal } from '../components/work/WorkItemRecordsModal';
import { ProductMediaPanel } from '../components/work/ProductMediaPanel';
import { ProductShareButtons } from '../components/work/ProductShareButtons';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { workItemService } from '../services/work.service';
import { mediaService } from '../services/media.service';
import type { WorkItemResponse } from '../types/work.types';
import { PencilIcon, PhotoIcon, TrashIcon } from '@heroicons/react/24/outline';

export const WorkItemDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { isLoadingDelete } = useAppSelector((state) => state.work);

  const [item, setItem] = useState<WorkItemResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isSuccessOpen, setIsSuccessOpen] = useState(false);
  const [isRecordsOpen, setIsRecordsOpen] = useState(false);
  const [isMediaOpen, setIsMediaOpen] = useState(false);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [photoCount, setPhotoCount] = useState(0);

  const loadItem = async () => {
    if (!id) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await workItemService.getWorkItemById(id);
      setItem(data);
    } catch (err: any) {
      setItem(null);
      setError(err?.response?.data?.message || 'Không tìm thấy sản phẩm');
    } finally {
      setIsLoading(false);
    }
  };

  const loadCover = async () => {
    if (!id) return;
    try {
      const photos = await mediaService.listByWorkItem(id);
      setPhotoCount(photos.length);
      setCoverUrl(photos[0]?.publicUrl ?? null);
    } catch {
      setPhotoCount(0);
      setCoverUrl(null);
    }
  };

  useEffect(() => {
    void loadItem();
    void loadCover();
  }, [id]);

  const formatCurrency = (amount: number): string =>
    new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);

  const formatDate = (dateString?: string): string => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('vi-VN');
  };

  const formatDateTime = (dateString?: string): string => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleString('vi-VN');
  };

  const formatCreatedSource = (source?: string): string => (source === 'cua' ? 'Cua' : 'Admin');

  const formatDifficultyLevel = (level: string): string => {
    if (!level) return level;
    return level.charAt(0).toUpperCase() + level.slice(1);
  };

  const statusClass = (status: string) => {
    switch (status) {
      case 'Tạo mới':
        return 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300';
      case 'Đang sản xuất':
        return 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300';
      case 'Hoàn thành':
        return 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200';
      default:
        return 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200';
    }
  };

  const handleDeleteConfirm = async () => {
    if (!item) return;
    try {
      await dispatch(deleteWorkItem(item.id)).unwrap();
      navigate('/work/items');
    } catch (err) {
      console.error('Error deleting work item:', err);
    }
  };

  if (isLoading) {
    return (
      <Layout>
        <div className="flex min-h-[50vh] items-center justify-center text-gray-500 dark:text-gray-400">
          Đang tải chi tiết sản phẩm...
        </div>
      </Layout>
    );
  }

  if (error || !item) {
    return (
      <Layout>
        <div className="flex min-h-[50vh] flex-col items-center justify-center px-4">
          <ErrorMessage message={error || 'Không tìm thấy sản phẩm'} />
          <button
            type="button"
            onClick={() => navigate('/work/items')}
            className="mt-4 min-h-11 rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
          >
            Quay lại danh sách sản phẩm
          </button>
        </div>
      </Layout>
    );
  }

  const overtimeLimit = item.maxOvertimeQuantity ?? Math.floor((item.totalQuantity || 0) / 4);
  const overtimeRemaining =
    item.remainingOvertimeQuantity ?? Math.max(0, overtimeLimit - (item.overtimeQuantityMade || 0));
  const made = item.quantityMade || 0;
  const progress = item.totalQuantity > 0 ? Math.round((made / item.totalQuantity) * 100) : 0;

  const rows: Array<{ label: string; value: string }> = [
    { label: 'Mã sản phẩm', value: item.productCode || '-' },
    { label: 'Cỡ', value: item.size ? `Cỡ ${item.size}` : '-' },
    { label: 'Hình dáng', value: item.shape || '-' },
    { label: 'Mô tả', value: item.description || '-' },
    { label: 'Loại hàng', value: item.fulfillmentType === 'internal' ? 'Nội bộ' : item.fulfillmentType === 'customer' ? 'Khách ngoài' : 'Chưa phân loại' },
    ...(item.fulfillmentType === 'customer'
      ? [{ label: 'Khách', value: item.customerName || 'Chưa chọn' }]
      : []),
    { label: 'Độ khó', value: formatDifficultyLevel(item.difficultyLevel) },
    { label: 'Giá mỗi mối hàn', value: formatCurrency(item.pricePerWeld) },
    { label: 'Số lượng cần làm', value: item.totalQuantity.toLocaleString('vi-VN') },
    { label: 'Số lượng được tăng ca', value: overtimeLimit.toLocaleString('vi-VN') },
    { label: 'Tăng ca còn lại', value: overtimeRemaining.toLocaleString('vi-VN') },
    { label: 'Số lượng đã sản xuất', value: `${made.toLocaleString('vi-VN')} (${progress}%)` },
    { label: 'Mối hàn/SP', value: String(item.weldsPerItem) },
    { label: 'Cân nặng', value: item.weight !== undefined ? `${item.weight.toFixed(2)} kg` : '-' },
    { label: 'Trạng thái', value: item.status },
    { label: 'Ngày xuất hàng', value: formatDate(item.estimatedDeliveryDate) },
    { label: 'Người tạo', value: formatCreatedSource(item.createdSource) },
    { label: 'Ngày tạo', value: formatDateTime(item.createdAt) },
    { label: 'Ngày cập nhật', value: formatDateTime(item.updatedAt) },
  ];

  return (
    <Layout>
      <div className="pt-2 lg:pt-6">
        <PageHero
          crumbs={[
            { label: 'Trang chủ', to: '/dashboard' },
            { label: 'Sản phẩm', to: '/work/items' },
            { label: 'Chi tiết' },
          ]}
          eyebrow="Xưởng"
          title={item.name}
          description={
            item.fulfillmentType === 'customer'
              ? `Khách: ${item.customerName || 'Chưa chọn'}`
              : 'Ảnh, tiến độ sản xuất và thông tin đầy đủ của sản phẩm.'
          }
          icon={<AppIcon name="products" className="h-10 w-10" />}
          actions={
            <>
              <button type="button" onClick={() => setIsMediaOpen(true)} className={heroSecondaryAction}>
                <PhotoIcon className="h-4 w-4" />
                Ảnh
              </button>
              <button type="button" onClick={() => setIsRecordsOpen(true)} className={heroSecondaryAction}>
                Sản xuất
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsEditing(true);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={heroPrimaryAction}
              >
                <PencilIcon className="h-4 w-4" />
                Sửa
              </button>
              <button
                type="button"
                onClick={() => setIsDeleteOpen(true)}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-red-500/90 px-4 text-sm font-semibold text-white hover:bg-red-500 sm:w-auto"
              >
                <TrashIcon className="h-4 w-4" />
                Xóa
              </button>
            </>
          }
        />

        {isEditing && (
          <div className={`mb-5 p-3 sm:p-6 ${pageSurfaceClass}`}>
            <h2 className="mb-4 text-lg font-semibold text-gray-900 dark:text-gray-100">Chỉnh sửa sản phẩm</h2>
            <WorkItemForm
              workItem={item}
              onCancel={() => setIsEditing(false)}
              onSuccess={() => {
                setIsEditing(false);
                setIsSuccessOpen(true);
                void loadItem();
                void loadCover();
              }}
            />
          </div>
        )}

        <div className={`${pageSurfaceClass} overflow-hidden`}>
          <div className="relative flex flex-col gap-4 border-b border-gray-200 p-4 dark:border-gray-700 sm:flex-row sm:items-center sm:p-6">
            <ProductShareButtons name={item.name} productCode={item.productCode} className="absolute right-2 top-2 sm:static sm:order-last sm:ml-auto sm:self-start" />
            <button
              type="button"
              onClick={() => setIsMediaOpen(true)}
              className="h-28 w-28 flex-shrink-0 overflow-hidden rounded-xl bg-gray-100 dark:bg-gray-700"
              aria-label="Ảnh sản phẩm"
            >
              {coverUrl ? (
                <img src={coverUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                <span className="flex h-full w-full items-center justify-center text-gray-400">
                  <PhotoIcon className="h-8 w-8" />
                </span>
              )}
            </button>
            <div className="min-w-0 sm:flex-1">
              <p className="break-words text-lg font-semibold text-gray-900 dark:text-gray-100">{item.name}</p>
              <p className="mt-1 font-mono text-sm text-gray-500">{item.productCode || 'Chưa có mã'}</p>
              {item.fulfillmentType === 'customer' && (
                <p className="mt-1 text-sm font-medium text-gray-900 dark:text-gray-100">
                  Khách: {item.customerName || 'Chưa chọn'}
                </p>
              )}
              <div className="mt-2 flex flex-wrap gap-2">
                <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${statusClass(item.status)}`}>
                  {item.status}
                </span>
                {item.size && (
                  <span className="inline-flex rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700 dark:bg-gray-700 dark:text-gray-200">
                    Cỡ {item.size}
                  </span>
                )}
              </div>
              <p className="mt-2 text-sm text-gray-500">
                {photoCount > 0 ? `${photoCount} ảnh` : 'Chưa có ảnh'}
              </p>
            </div>
          </div>

          <dl className="divide-y divide-gray-100 dark:divide-gray-700">
            {rows.map((row) => (
              <div key={row.label} className="flex items-start justify-between gap-4 px-4 py-3 sm:px-6">
                <dt className="text-sm text-gray-500 dark:text-gray-400">{row.label}</dt>
                <dd className="max-w-[60%] break-words text-right text-sm font-medium text-gray-900 dark:text-gray-100">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <WorkItemDeleteConfirm
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDeleteConfirm}
        workItem={item}
        isLoading={isLoadingDelete}
      />
      <WorkItemSuccessModal
        isOpen={isSuccessOpen}
        onClose={() => setIsSuccessOpen(false)}
        variant="update"
      />
      <WorkItemRecordsModal
        isOpen={isRecordsOpen}
        onClose={() => setIsRecordsOpen(false)}
        workItem={item}
      />
      {isMediaOpen && (
        <ProductMediaPanel
          workItem={item}
          onClose={() => setIsMediaOpen(false)}
          onChanged={() => void loadCover()}
        />
      )}
    </Layout>
  );
};
