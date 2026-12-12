import { useEffect, useRef, useState } from 'react';
import { Dialog, Transition } from '@headlessui/react';
import { CameraIcon, PhotoIcon, TrashIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { mediaService, type MediaAsset } from '../../services/media.service';
import { prepareProductPhoto } from '../work/ProductPhotoPicker';
import { ErrorMessage } from '../common/ErrorMessage';

interface ChangeAvatarModalProps {
  isOpen: boolean;
  onClose: () => void;
  firstName?: string;
  lastName?: string;
  avatar: MediaAsset | null;
  onChanged: (avatar: MediaAsset | null) => void;
}

export const ChangeAvatarModal = ({
  isOpen,
  onClose,
  firstName,
  lastName,
  avatar,
  onChanged,
}: ChangeAvatarModalProps) => {
  const cameraRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const initials = `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase() || 'U';

  useEffect(() => {
    if (isOpen) setError('');
  }, [isOpen]);

  const handleFile = async (fileList: FileList | null) => {
    const file = fileList?.[0];
    if (!file) return;
    setIsSaving(true);
    setError('');
    try {
      const prepared = await prepareProductPhoto(file);
      const saved = await mediaService.uploadMyAvatar(prepared);
      onChanged(saved);
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Không lưu được ảnh đại diện');
    } finally {
      setIsSaving(false);
      if (cameraRef.current) cameraRef.current.value = '';
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleRemove = async () => {
    setIsSaving(true);
    setError('');
    try {
      await mediaService.removeMyAvatar();
      onChanged(null);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Không xóa được ảnh đại diện');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Transition show={isOpen}>
      <Dialog onClose={onClose} className="relative z-50">
        <div className="fixed inset-0 bg-black/30" aria-hidden="true" />
        <div className="fixed inset-0 flex items-end sm:items-center justify-center p-3 sm:p-4">
          <Dialog.Panel className="w-full max-w-sm rounded-2xl bg-white dark:bg-gray-800 p-4 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <Dialog.Title className="text-base font-semibold text-gray-900 dark:text-gray-100">
                Đổi ảnh đại diện
              </Dialog.Title>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-gray-500"
                aria-label="Đóng"
              >
                <XMarkIcon className="h-6 w-6" />
              </button>
            </div>

            {error && <ErrorMessage message={error} className="mb-3" />}

            <div className="mb-4 flex justify-center">
              {avatar?.publicUrl ? (
                <img
                  src={avatar.publicUrl}
                  alt="Ảnh đại diện"
                  className="h-24 w-24 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-full bg-blue-600 text-2xl font-semibold text-white">
                  {initials}
                </div>
              )}
            </div>

            <input
              ref={cameraRef}
              type="file"
              accept="image/*"
              capture="user"
              className="hidden"
              onChange={(event) => void handleFile(event.target.files)}
            />
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,image/heic,image/heif,image/*"
              className="hidden"
              onChange={(event) => void handleFile(event.target.files)}
            />

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => cameraRef.current?.click()}
                className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 text-sm font-semibold text-white disabled:opacity-50"
              >
                <CameraIcon className="h-5 w-5" />
                {isSaving ? 'Đang lưu...' : 'Chụp ảnh'}
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => fileRef.current?.click()}
                className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl border border-gray-200 px-3 text-sm font-semibold text-gray-800 dark:border-gray-600 dark:text-gray-100 disabled:opacity-50"
              >
                <PhotoIcon className="h-5 w-5" />
                Chọn ảnh
              </button>
            </div>
            {avatar && (
              <button
                type="button"
                disabled={isSaving}
                onClick={() => void handleRemove()}
                className="mt-2 inline-flex min-h-11 w-full items-center justify-center gap-2 text-sm font-semibold text-red-600 disabled:opacity-50"
              >
                <TrashIcon className="h-4 w-4" />
                Xóa ảnh
              </button>
            )}
          </Dialog.Panel>
        </div>
      </Dialog>
    </Transition>
  );
};
