import { useEffect, useRef, useState } from 'react';
import { CameraIcon, PhotoIcon, TrashIcon } from '@heroicons/react/24/outline';
import type { MediaAsset } from '../../services/media.service';

const MAX_PHOTOS = 10;
const MAX_FILE_SIZE = 8 * 1024 * 1024;
const READY_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']);

export interface PendingProductPhoto {
  id: string;
  file: File;
  previewUrl: string;
}

interface ProductPhotoPickerProps {
  existing?: MediaAsset[];
  pending: PendingProductPhoto[];
  disabled?: boolean;
  onPendingChange: (photos: PendingProductPhoto[]) => void;
  onRemoveExisting?: (id: string) => void;
  error?: string;
  title?: string;
  maxPhotos?: number;
  limitMessage?: string;
  optionalTight?: boolean;
}

const extensionOf = (name: string) => {
  const index = name.lastIndexOf('.');
  return index >= 0 ? name.slice(index).toLowerCase() : '';
};

const canKeepOriginal = (file: File) => {
  if (READY_TYPES.has(file.type.toLowerCase())) return true;
  const ext = extensionOf(file.name);
  return ['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(ext) && (!file.type || file.type === 'application/octet-stream');
};

const encodeJpeg = async (file: File): Promise<File> => {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const context = canvas.getContext('2d');
  if (!context) {
    bitmap.close();
    throw new Error('Không xử lý được ảnh vừa chọn');
  }
  context.drawImage(bitmap, 0, 0);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
  if (!blob) {
    throw new Error('Không chuyển được ảnh sang JPG');
  }
  const baseName = file.name.replace(/\.[^.]+$/, '') || 'anh-san-pham';
  return new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' });
};

export const prepareProductPhoto = async (file: File): Promise<File> => {
  if (file.size > MAX_FILE_SIZE) {
    throw new Error('Mỗi ảnh tối đa 8MB');
  }

  if (canKeepOriginal(file)) {
    if (file.type === 'image/jpg') {
      return new File([file], file.name || 'anh-san-pham.jpg', { type: 'image/jpeg' });
    }
    if (!file.type) {
      const ext = extensionOf(file.name);
      const type =
        ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : ext === '.gif' ? 'image/gif' : 'image/jpeg';
      return new File([file], file.name || 'anh-san-pham.jpg', { type });
    }
    return file;
  }

  try {
    const converted = await encodeJpeg(file);
    if (converted.size > MAX_FILE_SIZE) {
      throw new Error('Mỗi ảnh tối đa 8MB');
    }
    return converted;
  } catch (error) {
    if (error instanceof Error && error.message.includes('8MB')) throw error;
    throw new Error('Chỉ nhận ảnh JPG, PNG, WEBP, GIF hoặc ảnh chụp từ điện thoại');
  }
};

export const ProductPhotoPicker = ({
  existing = [],
  pending,
  disabled = false,
  onPendingChange,
  onRemoveExisting,
  error,
  title = 'Ảnh sản phẩm',
  maxPhotos = MAX_PHOTOS,
  limitMessage,
  optionalTight = false,
}: ProductPhotoPickerProps) => {
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const [localError, setLocalError] = useState('');
  const [isPreparing, setIsPreparing] = useState(false);

  useEffect(() => {
    return () => {
      pending.forEach((photo) => URL.revokeObjectURL(photo.previewUrl));
    };
    // Revoke only when the picker unmounts. Parent owns the pending list.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const remaining = maxPhotos - existing.length - pending.length;

  const addFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setLocalError('');
    setIsPreparing(true);
    try {
      const selected = Array.from(fileList);
      if (selected.length > remaining) {
        throw new Error(limitMessage || `Chỉ lưu tối đa ${maxPhotos} ảnh cho một sản phẩm`);
      }
      const next: PendingProductPhoto[] = [];
      for (const raw of selected) {
        const file = await prepareProductPhoto(raw);
        next.push({
          id: `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2)}`,
          file,
          previewUrl: URL.createObjectURL(file),
        });
      }
      onPendingChange([...pending, ...next]);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Không đọc được ảnh');
    } finally {
      setIsPreparing(false);
      if (cameraRef.current) cameraRef.current.value = '';
      if (galleryRef.current) galleryRef.current.value = '';
    }
  };

  const removePending = (id: string) => {
    const target = pending.find((photo) => photo.id === id);
    if (target) URL.revokeObjectURL(target.previewUrl);
    onPendingChange(pending.filter((photo) => photo.id !== id));
  };

  return (
    <div className="rounded-lg border-2 border-dashed border-gray-300 bg-gray-50 p-3 dark:border-gray-600 dark:bg-gray-800/40 sm:p-4">
      <div className="mb-3">
        <label className="block text-sm sm:text-base font-medium text-gray-700 dark:text-gray-300">
          {title}
          <span className={`${optionalTight ? '' : 'ml-1'} text-xs font-normal text-gray-500 dark:text-gray-400`}>(Tùy chọn)</span>
        </label>
      </div>

      {(error || localError) && (
        <p className="mb-3 text-sm text-red-600 dark:text-red-400">{error || localError}</p>
      )}

      {(existing.length > 0 || pending.length > 0) && (
        <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {existing.map((item) => (
            <div key={item.id} className="relative overflow-hidden rounded-2xl bg-slate-100 dark:bg-slate-700">
              <img src={item.publicUrl} alt={item.originalName} className="h-32 w-full object-cover" />
              {onRemoveExisting && (
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onRemoveExisting(item.id)}
                  className="absolute right-1.5 top-1.5 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-red-600 shadow"
                  aria-label="Xóa ảnh đã lưu"
                >
                  <TrashIcon className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
          {pending.map((photo) => (
            <div key={photo.id} className="relative overflow-hidden rounded-2xl bg-slate-100 dark:bg-slate-700">
              <img src={photo.previewUrl} alt={photo.file.name} className="h-32 w-full object-cover" />
              <button
                type="button"
                disabled={disabled}
                onClick={() => removePending(photo.id)}
                className="absolute right-1.5 top-1.5 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-red-600 shadow"
                aria-label="Bỏ ảnh chưa lưu"
              >
                <TrashIcon className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        disabled={disabled || isPreparing || remaining <= 0}
        onChange={(event) => void addFiles(event.target.files)}
      />
      <input
        ref={galleryRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/heic,image/heif,image/*"
        multiple
        className="hidden"
        disabled={disabled || isPreparing || remaining <= 0}
        onChange={(event) => void addFiles(event.target.files)}
      />

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={disabled || isPreparing || remaining <= 0}
          onClick={() => cameraRef.current?.click()}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-blue-600 px-3 text-base font-semibold text-white disabled:opacity-50"
        >
          <CameraIcon className="h-5 w-5" />
          Chụp ảnh
        </button>
        <button
          type="button"
          disabled={disabled || isPreparing || remaining <= 0}
          onClick={() => galleryRef.current?.click()}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-blue-200 bg-white px-3 text-base font-semibold text-blue-700 disabled:opacity-50 dark:border-blue-700 dark:bg-gray-800 dark:text-blue-300"
        >
          <PhotoIcon className="h-5 w-5" />
          {isPreparing ? 'Đang đọc ảnh...' : 'Chọn ảnh'}
        </button>
      </div>
      <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
        Tối đa {maxPhotos} ảnh, mỗi ảnh 8MB. Còn chọn được {Math.max(remaining, 0)} ảnh.
      </p>
    </div>
  );
};
