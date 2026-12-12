import { useEffect, useRef, useState } from 'react';
import { CameraIcon, PhotoIcon, TrashIcon } from '@heroicons/react/24/outline';
import type { EmployeeResponse } from '../../types/employee.types';
import { mediaService, type MediaAsset } from '../../services/media.service';
import { prepareProductPhoto } from '../work/ProductPhotoPicker';
import { EmployeeAvatar } from './EmployeeAvatar';
import { ErrorMessage } from '../common/ErrorMessage';

interface EmployeeProfileSectionProps {
  employee: EmployeeResponse;
}

export const EmployeeProfileSection = ({ employee }: EmployeeProfileSectionProps) => {
  const cameraRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [avatar, setAvatar] = useState<MediaAsset | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError('');
    mediaService
      .getEmployeeAvatar(employee.id)
      .then((data) => {
        if (!cancelled) setAvatar(data);
      })
      .catch((err: any) => {
        if (!cancelled) setError(err?.response?.data?.message || 'Không tải được ảnh nhân viên');
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [employee.id]);

  const handleFile = async (fileList: FileList | null) => {
    const file = fileList?.[0];
    if (!file) return;
    setIsSaving(true);
    setError('');
    try {
      const prepared = await prepareProductPhoto(file);
      const saved = await mediaService.uploadEmployeeAvatar(employee.id, prepared);
      setAvatar(saved);
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Không lưu được ảnh nhân viên');
    } finally {
      setIsSaving(false);
      if (cameraRef.current) cameraRef.current.value = '';
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleRemove = async () => {
    if (!avatar) return;
    setIsSaving(true);
    setError('');
    try {
      await mediaService.remove(avatar.id);
      setAvatar(null);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Không xóa được ảnh nhân viên');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800 sm:p-6">
      <div className="flex items-start justify-between mb-4 sm:mb-6">
        <h2 className="text-lg font-semibold text-gray-900">Hồ sơ</h2>
      </div>

      {error && <ErrorMessage message={error} className="mb-4" />}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-6">
        <div className="flex w-full flex-col items-center gap-3 sm:w-56 sm:items-stretch">
          <div className="relative">
            {isLoading ? (
              <div className="h-24 w-24 rounded-full bg-gray-100" />
            ) : (
              <EmployeeAvatar
                firstName={employee.firstName}
                lastName={employee.lastName}
                publicUrl={avatar?.publicUrl}
                className="h-24 w-24"
                textClassName="text-2xl"
              />
            )}
            <div className="absolute bottom-0 left-0 h-7 w-7 bg-blue-600 rounded-full flex items-center justify-center text-white text-[10px] font-semibold border-2 border-white shadow-sm">
              {employee.employeeId?.slice(-4).toUpperCase() || 'EMP'}
            </div>
          </div>

          <input
            ref={cameraRef}
            type="file"
            accept="image/*"
            capture="environment"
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

          <div className="grid w-full grid-cols-2 gap-2">
            <button
              type="button"
              disabled={isSaving}
              onClick={() => cameraRef.current?.click()}
              className="inline-flex min-h-12 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-blue-600 px-3 text-sm font-semibold text-white disabled:opacity-50"
            >
              <CameraIcon className="h-5 w-5" />
              {isSaving ? 'Đang lưu...' : 'Chụp ảnh'}
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={() => fileRef.current?.click()}
              className="inline-flex min-h-12 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-gray-200 bg-white px-3 text-sm font-semibold text-gray-800 disabled:opacity-50"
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
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold text-red-600 disabled:opacity-50"
            >
              <TrashIcon className="h-4 w-4" />
              Xóa ảnh
            </button>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="mb-2">
            <h3 className="text-xl font-bold text-gray-900 sm:text-2xl break-words">
              {employee.firstName} {employee.lastName}
            </h3>
          </div>
          <div className="mb-1">
            <span className="text-base font-medium text-gray-700">{employee.position}</span>
            {employee.department && (
              <>
                <span className="mx-2 text-gray-400">|</span>
                <span className="text-base text-gray-600">{employee.department}</span>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
