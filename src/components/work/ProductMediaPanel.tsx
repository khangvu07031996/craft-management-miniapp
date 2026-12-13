import { useEffect, useRef, useState } from 'react';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  PhotoIcon,
  TrashIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import { mediaService, type MediaAsset } from '../../services/media.service';
import type { WorkItemResponse } from '../../types/work.types';
import { ErrorMessage } from '../common/ErrorMessage';
import { prepareProductPhoto } from './ProductPhotoPicker';

interface ProductMediaPanelProps {
  workItem: Pick<WorkItemResponse, 'id' | 'name'>;
  onClose: () => void;
  onChanged?: () => void;
  canDelete?: boolean;
  currentUserId?: string;
}

const SWIPE_DISTANCE = 48;

export const ProductMediaPanel = ({ workItem, onClose, onChanged, canDelete = true, currentUserId }: ProductMediaPanelProps) => {
  const [items, setItems] = useState<MediaAsset[]>([]);
  const [index, setIndex] = useState(0);
  const [dragX, setDragX] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ pointerId: number; startX: number; startY: number; axis: 'x' | 'y' | null } | null>(null);

  const loadItems = async (keepIndex = false) => {
    setIsLoading(true);
    setError('');
    try {
      const data = await mediaService.listByWorkItem(workItem.id);
      setItems(data);
      setIndex((current) => {
        if (data.length === 0) return 0;
        if (!keepIndex) return 0;
        return Math.min(current, data.length - 1);
      });
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Không tải được ảnh sản phẩm');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadItems();
  }, [workItem.id]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'ArrowRight') setIndex((current) => Math.min(current + 1, Math.max(items.length - 1, 0)));
      if (event.key === 'ArrowLeft') setIndex((current) => Math.max(current - 1, 0));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [items.length, onClose]);

  const goTo = (next: number) => {
    if (items.length === 0) return;
    setIndex(Math.max(0, Math.min(next, items.length - 1)));
    setDragX(0);
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (items.length < 2) return;
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      axis: null,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!drag.axis) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      drag.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
    }
    if (drag.axis !== 'x') return;
    event.preventDefault();
    const atStart = index === 0 && dx > 0;
    const atEnd = index === items.length - 1 && dx < 0;
    setDragX(atStart || atEnd ? dx * 0.35 : dx);
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.startX;
    dragRef.current = null;
    if (drag.axis === 'x' && Math.abs(dx) >= SWIPE_DISTANCE) {
      goTo(dx < 0 ? index + 1 : index - 1);
      return;
    }
    setDragX(0);
  };

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setIsUploading(true);
    setError('');
    try {
      const prepared: File[] = [];
      for (const file of Array.from(fileList)) {
        prepared.push(await prepareProductPhoto(file));
      }
      if (items.length + prepared.length > 10) {
        throw new Error('Chỉ lưu tối đa 10 ảnh cho một sản phẩm');
      }
      await mediaService.upload(workItem.id, prepared);
      const data = await mediaService.listByWorkItem(workItem.id);
      setItems(data);
      setIndex(Math.max(data.length - 1, 0));
      onChanged?.();
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Không lưu được ảnh');
    } finally {
      setIsUploading(false);
      if (fileRef.current) fileRef.current.value = '';
      if (cameraRef.current) cameraRef.current.value = '';
    }
  };

  const handleDelete = async () => {
    const currentItem = items[index];
    if (!currentItem) return;
    setError('');
    try {
      await mediaService.remove(currentItem.id);
      const nextItems = items.filter((item) => item.id !== currentItem.id);
      setItems(nextItems);
      setIndex((value) => Math.min(value, Math.max(nextItems.length - 1, 0)));
      onChanged?.();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Không xóa được ảnh');
    }
  };

  const current = items[index];
  const canRemoveCurrent = Boolean(
    current && (canDelete || (currentUserId && current.createdBy === currentUserId))
  );

  return (
    <div className="fixed inset-0 z-[60] flex flex-col overflow-hidden text-white">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,#334155_0%,#0f172a_48%,#020617_100%)]" />
      {current && (
        <img
          src={current.publicUrl}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full scale-125 object-cover opacity-50 blur-3xl"
        />
      )}
      {!current && (
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_15%,rgba(96,165,250,0.35),transparent_42%),radial-gradient(circle_at_85%_80%,rgba(251,191,36,0.18),transparent_38%)]" />
      )}
      <div className="absolute inset-0 bg-slate-950/30" />

      <div className="relative z-10 flex items-start justify-between gap-3 px-3 pb-2 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <div className="min-w-0 rounded-2xl bg-white/10 px-3 py-2 shadow-lg shadow-black/10 ring-1 ring-white/15 backdrop-blur-xl">
          <h2 className="text-base font-semibold">Ảnh sản phẩm</h2>
          <p className="truncate text-xs text-white/75">{workItem.name}</p>
        </div>
        <div className="flex items-center gap-2">
          {items.length > 0 && (
            <span className="rounded-full bg-white/15 px-2.5 py-1.5 text-xs font-semibold ring-1 ring-white/15 backdrop-blur-xl">
              {index + 1}/{items.length}
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/12 text-white ring-1 ring-white/15 backdrop-blur-xl hover:bg-white/20"
            aria-label="Đóng"
          >
            <XMarkIcon className="h-6 w-6" />
          </button>
        </div>
      </div>

      <div className="relative z-10 min-h-0 flex-1 px-3 py-2">
        {error && (
          <div className="absolute left-3 right-3 top-2 z-20">
            <ErrorMessage message={error} />
          </div>
        )}
        {isLoading ? (
          <p className="px-2 pt-8 text-sm text-white/75">Đang tải ảnh...</p>
        ) : items.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center rounded-[28px] bg-white/10 px-6 text-center ring-1 ring-white/15 backdrop-blur-xl">
            <PhotoIcon className="h-12 w-12 text-white/55" />
            <p className="mt-3 text-sm text-white/75">Chưa có ảnh. Chụp hoặc chọn nhiều ảnh bên dưới.</p>
          </div>
        ) : (
          <>
            <div
              ref={stageRef}
              className="h-full touch-pan-y overflow-hidden rounded-[28px] bg-white/10 shadow-2xl shadow-black/20 ring-1 ring-white/20 backdrop-blur-xl"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              aria-label="Vuốt để xem ảnh sản phẩm"
            >
              <div
                className={`flex h-full ${dragX === 0 ? 'transition-transform duration-200' : ''}`}
                style={{ transform: `translateX(calc(${-index * 100}% + ${dragX}px))` }}
              >
                {items.map((item) => (
                  <div key={item.id} className="flex h-full w-full shrink-0 items-center justify-center p-3">
                    <img
                      src={item.publicUrl}
                      alt={item.originalName}
                      draggable={false}
                      className="max-h-full max-w-full rounded-2xl object-contain shadow-lg shadow-black/20"
                    />
                  </div>
                ))}
              </div>
            </div>

            {items.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => goTo(index - 1)}
                  disabled={index === 0}
                  className="absolute left-5 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-slate-900 shadow-lg disabled:opacity-30 sm:inline-flex"
                  aria-label="Ảnh trước"
                >
                  <ChevronLeftIcon className="h-6 w-6" />
                </button>
                <button
                  type="button"
                  onClick={() => goTo(index + 1)}
                  disabled={index === items.length - 1}
                  className="absolute right-5 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-slate-900 shadow-lg disabled:opacity-30 sm:inline-flex"
                  aria-label="Ảnh sau"
                >
                  <ChevronRightIcon className="h-6 w-6" />
                </button>
              </>
            )}
          </>
        )}
      </div>

      {items.length > 1 && (
        <div className="relative z-10 flex gap-2 overflow-x-auto px-4 py-2">
          {items.map((item, itemIndex) => (
            <button
              key={item.id}
              type="button"
              onClick={() => goTo(itemIndex)}
              className={`h-14 w-14 shrink-0 overflow-hidden rounded-2xl ring-2 transition ${
                itemIndex === index ? 'ring-white' : 'ring-white/20 opacity-70'
              }`}
              aria-label={`Xem ảnh ${itemIndex + 1}`}
            >
              <img src={item.publicUrl} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}

      <div className="relative z-10 mx-3 mb-[max(0.75rem,env(safe-area-inset-bottom))] rounded-[24px] bg-white/12 p-3 shadow-xl shadow-black/20 ring-1 ring-white/15 backdrop-blur-xl">
        <input
          ref={cameraRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(event) => void handleFiles(event.target.files)}
        />
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,image/heic,image/heif,image/*"
          multiple
          className="hidden"
          onChange={(event) => void handleFiles(event.target.files)}
        />
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={isUploading}
            onClick={() => cameraRef.current?.click()}
            className="inline-flex min-h-12 items-center justify-center rounded-2xl bg-blue-500 px-4 text-base font-semibold text-white shadow-lg shadow-blue-950/30 disabled:opacity-50"
          >
            {isUploading ? 'Đang lưu ảnh...' : 'Chụp ảnh'}
          </button>
          <button
            type="button"
            disabled={isUploading}
            onClick={() => fileRef.current?.click()}
            className="inline-flex min-h-12 items-center justify-center rounded-2xl bg-white px-4 text-base font-semibold text-slate-900 disabled:opacity-50"
          >
            Chọn ảnh
          </button>
        </div>
        {canRemoveCurrent && (
          <button
            type="button"
            onClick={() => void handleDelete()}
            className="mt-2 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl text-sm font-semibold text-rose-200"
          >
            <TrashIcon className="h-4 w-4" />
            Xóa ảnh này
          </button>
        )}
      </div>
    </div>
  );
};
