import { useState, useEffect, useMemo, useRef } from 'react';
import type { FormEvent } from 'react';
import { CameraIcon, PhotoIcon, TrashIcon } from '@heroicons/react/24/outline';
import type { CreateEmployeeDto, UpdateEmployeeDto, EmployeeResponse } from '../../types/employee.types';
import { EmployeeStatus } from '../../types/employee.types';
import { Input } from '../common/Input';
import { Button } from '../common/Button';
import { validateEmail, validateRequired, validateNumber, validateDate } from '../../utils/validation';
import { formatDateForInput } from '../../utils/date';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { fetchWorkTypes } from '../../store/slices/workSlice';
import { mediaService } from '../../services/media.service';
import { prepareProductPhoto } from '../work/ProductPhotoPicker';
import { EmployeeAvatar } from './EmployeeAvatar';

interface EmployeeFormProps {
  employee?: EmployeeResponse | null;
  onSubmit: (data: CreateEmployeeDto | UpdateEmployeeDto, photo?: File | null) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export const EmployeeForm = ({ employee, onSubmit, onCancel, isLoading }: EmployeeFormProps) => {
  const isEditMode = !!employee;
  const dispatch = useAppDispatch();
  const { workTypes } = useAppSelector((state) => state.work);
  const cameraRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [pendingPhoto, setPendingPhoto] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [existingPhotoUrl, setExistingPhotoUrl] = useState('');
  const [photoError, setPhotoError] = useState('');

  const departments = useMemo(() => {
    const names = workTypes.map((type) => type.department.trim()).filter(Boolean);
    if (employee?.department && !names.includes(employee.department)) {
      names.push(employee.department);
    }
    return Array.from(new Set(names)).sort((a, b) => a.localeCompare(b, 'vi'));
  }, [workTypes, employee?.department]);

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    position: '',
    department: '',
    salary: '',
    hireDate: '',
    managerId: '',
    status: EmployeeStatus.ACTIVE,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    dispatch(fetchWorkTypes());
  }, [dispatch]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  useEffect(() => {
    let cancelled = false;
    setPendingPhoto(null);
    setPreviewUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      return '';
    });
    setPhotoError('');
    if (!employee) {
      setExistingPhotoUrl('');
      return;
    }
    mediaService
      .getEmployeeAvatar(employee.id)
      .then((avatar) => {
        if (!cancelled) setExistingPhotoUrl(avatar?.publicUrl || '');
      })
      .catch(() => {
        if (!cancelled) setExistingPhotoUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [employee]);

  useEffect(() => {
    if (employee) {
      setFormData({
        firstName: employee.firstName || '',
        lastName: employee.lastName || '',
        email: employee.email || '',
        phoneNumber: employee.phoneNumber || '',
        position: employee.position || '',
        department: employee.department || '',
        salary: employee.salary?.toString() || '',
        hireDate: employee.hireDate ? formatDateForInput(employee.hireDate) : '',
        managerId: employee.managerId || '',
        status: (employee.status as EmployeeStatus) || EmployeeStatus.ACTIVE,
      });
    } else {
      // Reset form when employee is cleared
      setFormData({
        firstName: '',
        lastName: '',
        email: '',
        phoneNumber: '',
        position: '',
        department: '',
        salary: '',
        hireDate: '',
        managerId: '',
        status: EmployeeStatus.ACTIVE,
      });
    }
  }, [employee]);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!validateRequired(formData.firstName)) {
      newErrors.firstName = 'Họ là bắt buộc';
    }

    if (!validateRequired(formData.lastName)) {
      newErrors.lastName = 'Tên là bắt buộc';
    }

    if (!validateRequired(formData.email)) {
      newErrors.email = 'Email là bắt buộc';
    } else if (!validateEmail(formData.email)) {
      newErrors.email = 'Định dạng email không hợp lệ';
    }

    if (!validateRequired(formData.position)) {
      newErrors.position = 'Vị trí là bắt buộc';
    }

    if (!validateRequired(formData.department)) {
      newErrors.department = 'Phòng ban là bắt buộc';
    }

    if (!validateRequired(formData.hireDate)) {
      newErrors.hireDate = 'Ngày bắt đầu làm việc là bắt buộc';
    } else if (!validateDate(formData.hireDate)) {
      newErrors.hireDate = 'Định dạng ngày không hợp lệ';
    }

    if (formData.salary && !validateNumber(formData.salary)) {
      newErrors.salary = 'Lương phải là số dương';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    const submitData: CreateEmployeeDto | UpdateEmployeeDto = {
      firstName: formData.firstName,
      lastName: formData.lastName,
      email: formData.email,
      position: formData.position,
      department: formData.department,
      hireDate: formData.hireDate,
      status: formData.status,
      ...(formData.phoneNumber && { phoneNumber: formData.phoneNumber }),
      ...(formData.salary && { salary: parseFloat(formData.salary) }),
      ...(formData.managerId && { managerId: formData.managerId }),
    };

    onSubmit(submitData, pendingPhoto);
  };

  const handlePhoto = async (fileList: FileList | null) => {
    const file = fileList?.[0];
    if (!file) return;
    setPhotoError('');
    try {
      const prepared = await prepareProductPhoto(file);
      setPendingPhoto(prepared);
      setPreviewUrl((current) => {
        if (current) URL.revokeObjectURL(current);
        return URL.createObjectURL(prepared);
      });
    } catch (error: any) {
      setPhotoError(error?.message || 'Không đọc được ảnh');
    } finally {
      if (cameraRef.current) cameraRef.current.value = '';
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const clearPendingPhoto = () => {
    setPendingPhoto(null);
    setPreviewUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      return '';
    });
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 pb-6 sm:pb-4">
      <div className="rounded-xl border border-gray-200 dark:border-gray-700 p-3 sm:p-4">
        <p className="mb-3 text-sm font-medium text-gray-700 dark:text-gray-300">Ảnh nhân viên</p>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <EmployeeAvatar
            firstName={formData.firstName || 'N'}
            lastName={formData.lastName || 'V'}
            publicUrl={previewUrl || existingPhotoUrl || undefined}
            className="h-20 w-20"
            textClassName="text-xl"
          />
          <div className="grid flex-1 grid-cols-2 gap-2">
            <button
              type="button"
              disabled={isLoading}
              onClick={() => cameraRef.current?.click()}
              className="inline-flex min-h-12 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-blue-600 px-3 text-sm font-semibold text-white disabled:opacity-50"
            >
              <CameraIcon className="h-5 w-5" />
              Chụp ảnh
            </button>
            <button
              type="button"
              disabled={isLoading}
              onClick={() => fileRef.current?.click()}
              className="inline-flex min-h-12 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-gray-200 bg-white px-3 text-sm font-semibold text-gray-800 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100 disabled:opacity-50"
            >
              <PhotoIcon className="h-5 w-5" />
              Chọn ảnh
            </button>
          </div>
        </div>
        {pendingPhoto && (
          <button
            type="button"
            onClick={clearPendingPhoto}
            className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-red-600"
          >
            <TrashIcon className="h-4 w-4" />
            Bỏ ảnh vừa chọn
          </button>
        )}
        {photoError && <p className="mt-2 text-xs text-red-600 dark:text-red-400">{photoError}</p>}
        <input
          ref={cameraRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(event) => void handlePhoto(event.target.files)}
        />
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,image/heic,image/heif,image/*"
          className="hidden"
          onChange={(event) => void handlePhoto(event.target.files)}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input
          label="Họ"
          name="firstName"
          value={formData.firstName}
          onChange={handleChange}
          error={errors.firstName}
          required
        />
        <Input
          label="Tên"
          name="lastName"
          value={formData.lastName}
          onChange={handleChange}
          error={errors.lastName}
          required
        />
        <Input
          label="Email"
          type="email"
          name="email"
          value={formData.email}
          onChange={handleChange}
          error={errors.email}
          required
        />
        <Input
          label="Số điện thoại"
          type="tel"
          name="phoneNumber"
          value={formData.phoneNumber}
          onChange={handleChange}
          error={errors.phoneNumber}
        />
        <Input
          label="Vị trí"
          name="position"
          value={formData.position}
          onChange={handleChange}
          error={errors.position}
          required
        />
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
            Phòng ban
            <span className="text-red-500 dark:text-red-400 ml-1">*</span>
          </label>
          <select
            name="department"
            value={formData.department}
            onChange={handleChange}
            required
            className={`w-full min-h-11 px-3 py-2.5 text-base sm:text-sm border rounded-lg bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent transition-all ${
              errors.department ? 'border-red-500 dark:border-red-400' : 'border-gray-200 dark:border-gray-600'
            }`}
          >
            <option value="">Chọn phòng ban</option>
            {departments.map((department) => (
              <option key={department} value={department}>
                {department}
              </option>
            ))}
          </select>
          {errors.department && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.department}</p>}
          {departments.length === 0 && (
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Chưa có phòng ban. Thêm phòng ban trong Loại công việc.</p>
          )}
        </div>
        <Input
          label="Lương"
          type="number"
          name="salary"
          value={formData.salary}
          onChange={handleChange}
          error={errors.salary}
        />
        <Input
          label="Ngày bắt đầu làm việc"
          type="date"
          name="hireDate"
          value={formData.hireDate}
          onChange={handleChange}
          error={errors.hireDate}
          required
        />
        <Input
          label="Mã người quản lý"
          name="managerId"
          value={formData.managerId}
          onChange={handleChange}
          error={errors.managerId}
        />
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
            Trạng thái
            <span className="text-red-500 dark:text-red-400 ml-1">*</span>
          </label>
          <select
            name="status"
            value={formData.status}
            onChange={handleChange}
            className={`w-full px-3 py-2 text-sm border rounded-lg bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent transition-all ${
              errors.status ? 'border-red-500 dark:border-red-400' : 'border-gray-200 dark:border-gray-600'
            }`}
          >
            <option value={EmployeeStatus.ACTIVE}>Đang làm việc</option>
            <option value={EmployeeStatus.INACTIVE}>Đã nghỉ việc</option>
          </select>
          {errors.status && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.status}</p>}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row justify-end gap-2 pt-4 mb-4">
        <Button type="button" variant="outline" onClick={onCancel} className="w-full sm:w-auto">
          Hủy
        </Button>
        <Button type="submit" isLoading={isLoading} className="w-full sm:w-auto">
          {isEditMode ? 'Cập nhật' : 'Tạo mới'}
        </Button>
      </div>
    </form>
  );
};

