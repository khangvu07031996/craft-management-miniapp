import { useState, useEffect, useRef } from 'react';
import type { FormEvent } from 'react';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { createWorkItem, updateWorkItem } from '../../store/slices/workSlice';
import type { CreateWorkItemDto, UpdateWorkItemDto, WorkItemResponse, DifficultyLevel } from '../../types/work.types';
import { DifficultyLevel as DifficultyLevelEnum } from '../../types/work.types';
import { Input } from '../common/Input';
import { Button } from '../common/Button';
import { Combobox } from '@headlessui/react';
import { ChevronUpDownIcon, CheckIcon } from '@heroicons/react/24/outline';
import { workItemService } from '../../services/work.service';
import { employeeService } from '../../services/employee.service';
import { steelCustomerService, type SteelCustomer } from '../../services/steelCustomer.service';
import { EmployeeStatus, type EmployeeResponse } from '../../types/employee.types';
import { formatEmployeeDisplayName } from '../../utils/employeeDisplayName';
import { mediaService, type MediaAsset } from '../../services/media.service';
import { ProductPhotoPicker, type PendingProductPhoto } from './ProductPhotoPicker';

interface WorkItemFormProps {
  workItem?: WorkItemResponse | null;
  onCancel: () => void;
  onSuccess: (action: 'create' | 'update') => void;
}

const DEFAULT_OVERTIME_RATIO = '4' as const;

const OVERTIME_RATIO_OPTIONS = [
  { value: '4', label: '1/4 tổng số lượng (mặc định)' },
  { value: '3', label: '1/3 tổng số lượng' },
  { value: '5', label: '1/5 tổng số lượng' },
  { value: '2', label: '1/2 tổng số lượng' },
  { value: '6', label: '1/6 tổng số lượng' },
  { value: '8', label: '1/8 tổng số lượng' },
  { value: 'custom', label: 'Tùy chỉnh' },
] as const;

type OvertimeRatioDivisor = (typeof OVERTIME_RATIO_OPTIONS)[number]['value'];

const calcMaxOvertimeFromRatio = (totalQuantity: string, divisor: OvertimeRatioDivisor): string => {
  if (divisor === 'custom') {
    return '';
  }
  const qty = parseInt(totalQuantity, 10);
  const ratio = parseInt(divisor, 10);
  if (!Number.isFinite(qty) || qty < 0 || !Number.isFinite(ratio) || ratio <= 0) {
    return '';
  }
  return String(Math.floor(qty / ratio));
};

const inferOvertimeRatio = (totalQuantity?: number, maxOvertimeQuantity?: number): OvertimeRatioDivisor => {
  const total = Number(totalQuantity) || 0;
  const maxOvertime = Number(maxOvertimeQuantity);
  if (!Number.isFinite(maxOvertime) || maxOvertime < 0) {
    return DEFAULT_OVERTIME_RATIO;
  }
  if (total <= 0) {
    return maxOvertime === 0 ? DEFAULT_OVERTIME_RATIO : 'custom';
  }
  for (const option of OVERTIME_RATIO_OPTIONS) {
    if (option.value === 'custom') continue;
    if (Math.floor(total / parseInt(option.value, 10)) === maxOvertime) {
      return option.value;
    }
  }
  return 'custom';
};

export const WorkItemForm = ({ workItem, onCancel, onSuccess }: WorkItemFormProps) => {
  const dispatch = useAppDispatch();
  const { isLoadingCreate, isLoadingUpdate } = useAppSelector((state) => state.work);

  const isEditMode = !!workItem;
  const isSubmitting = isEditMode ? isLoadingUpdate : isLoadingCreate;
  const submitLockRef = useRef(false);

  const [formData, setFormData] = useState({
    description: '',
    shape: '',
    sizes: [] as string[],
    difficultyLevel: 'dễ' as DifficultyLevel,
    pricePerWeld: '',
    totalQuantity: '',
    weldsPerItem: '',
    estimatedDeliveryDate: '',
    weight: '',
    maxOvertimeQuantity: '',
    fulfillmentType: '' as '' | 'customer' | 'internal',
    customerId: '',
    mainEmployeeId: '',
  });
  const [customers, setCustomers] = useState<SteelCustomer[]>([]);
  const [employees, setEmployees] = useState<EmployeeResponse[]>([]);
  const [sizeSpecs, setSizeSpecs] = useState<Record<string, { pricePerWeld: string; weldsPerItem: string }>>({});
  const [overrideSizePricing, setOverrideSizePricing] = useState(false);
  const [maxOvertimeTouched, setMaxOvertimeTouched] = useState(false);
  const [overtimeRatioDivisor, setOvertimeRatioDivisor] = useState<OvertimeRatioDivisor>(DEFAULT_OVERTIME_RATIO);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pendingPhotos, setPendingPhotos] = useState<PendingProductPhoto[]>([]);
  const [existingPhotos, setExistingPhotos] = useState<MediaAsset[]>([]);
  const [photoError, setPhotoError] = useState('');
  const [isSavingPhotos, setIsSavingPhotos] = useState(false);
  const createdIdsRef = useRef<string[] | null>(null);
  const updatedRef = useRef(false);
  
  // STT selection state
  const [mode, setMode] = useState<'new' | 'existing'>('new');
  const [sequences, setSequences] = useState<Array<{
    sequence: number;
    sizes: string[];
    productCodes: string[];
    description?: string;
    shape?: string;
    fulfillmentType?: 'customer' | 'internal';
    customerId?: string;
  }>>([]);
  const [selectedSequence, setSelectedSequence] = useState<{
    sequence: number;
    sizes: string[];
    productCodes: string[];
    description?: string;
    shape?: string;
    fulfillmentType?: 'customer' | 'internal';
    customerId?: string;
  } | null>(null);
  const [sttSearchQuery, setSttSearchQuery] = useState('');

  // Fetch sequences on mount (create mode only)
  useEffect(() => {
    if (!isEditMode) {
      const now = new Date();
      workItemService.getSequencesInMonth(now.getFullYear(), now.getMonth() + 1)
        .then(setSequences)
        .catch(console.error);
    }
  }, [isEditMode]);

  // Danh sách nhân viên để chọn người làm chính (lưu local, không đụng store dùng chung)
  useEffect(() => {
    let cancelled = false;
    employeeService
      .getAllEmployees({}, { page: 1, pageSize: 1000 })
      .then((response) => {
        if (!cancelled) setEmployees(response.data || []);
      })
      .catch(() => {
        if (!cancelled) setEmployees([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    steelCustomerService
      .list()
      .then((items) => {
        if (!cancelled) setCustomers(items);
      })
      .catch(() => {
        if (!cancelled) setCustomers([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (workItem) {
      setFormData({
        description: workItem.description || '',
        shape: workItem.shape || '',
        sizes: workItem.size ? [workItem.size] : [], // Edit mode: show current size (read-only)
        difficultyLevel: workItem.difficultyLevel,
        pricePerWeld: workItem.pricePerWeld.toString(),
        totalQuantity: workItem.totalQuantity.toString(),
        weldsPerItem: workItem.weldsPerItem.toString(),
        estimatedDeliveryDate: workItem.estimatedDeliveryDate || '',
        weight: workItem.weight !== undefined ? workItem.weight.toString() : '',
        maxOvertimeQuantity: (workItem.maxOvertimeQuantity ?? Math.floor((workItem.totalQuantity || 0) / 4)).toString(),
        fulfillmentType: workItem.fulfillmentType || '',
        customerId: workItem.customerId || '',
        mainEmployeeId: workItem.mainEmployeeId || '',
      });
      const inferredRatio = inferOvertimeRatio(
        workItem.totalQuantity,
        workItem.maxOvertimeQuantity ?? Math.floor((workItem.totalQuantity || 0) / 4)
      );
      setOvertimeRatioDivisor(inferredRatio);
      setMaxOvertimeTouched(inferredRatio === 'custom');
      setSizeSpecs({});
      setOverrideSizePricing(false);
    } else {
      setFormData({
        description: '',
        shape: '',
        sizes: [],
        difficultyLevel: DifficultyLevelEnum.EASY,
        pricePerWeld: '',
        totalQuantity: '0',
        weldsPerItem: '0',
        estimatedDeliveryDate: '',
        weight: '',
        maxOvertimeQuantity: '0',
        fulfillmentType: '',
        customerId: '',
        mainEmployeeId: '',
      });
      setOvertimeRatioDivisor(DEFAULT_OVERTIME_RATIO);
      setMaxOvertimeTouched(false);
      setSizeSpecs({});
      setOverrideSizePricing(false);
    }
  }, [workItem]);

  useEffect(() => {
    if (!workItem) {
      setExistingPhotos([]);
      return;
    }
    let cancelled = false;
    mediaService.listByWorkItem(workItem.id)
      .then((items) => {
        if (!cancelled) setExistingPhotos(items);
      })
      .catch(() => {
        if (!cancelled) setPhotoError('Không tải được ảnh đã lưu của sản phẩm');
      });
    return () => {
      cancelled = true;
    };
  }, [workItem]);

  const uploadPendingPhotos = async (workItemIds: string[]) => {
    if (pendingPhotos.length === 0) return;
    const files = pendingPhotos.map((photo) => photo.file);
    for (const workItemId of workItemIds) {
      await mediaService.upload(workItemId, files);
    }
  };

  const handleRemoveExistingPhoto = async (id: string) => {
    setPhotoError('');
    try {
      await mediaService.remove(id);
      setExistingPhotos((prev) => prev.filter((item) => item.id !== id));
    } catch (error: any) {
      setPhotoError(error?.response?.data?.message || 'Không xóa được ảnh');
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    // Description and shape are optional - no validation needed

    // Validate STT selection when mode is 'existing'
    if (!isEditMode && mode === 'existing' && !selectedSequence) {
      newErrors.sequence = 'Phải chọn STT';
    }

    // Sizes are required (only for create mode)
    if (!isEditMode && (!formData.sizes || formData.sizes.length === 0)) {
      newErrors.sizes = 'Phải chọn ít nhất 1 cỡ sản phẩm';
    }

    if (formData.fulfillmentType !== 'customer' && formData.fulfillmentType !== 'internal') {
      newErrors.fulfillmentType = 'Phải chọn khách ngoài hoặc nội bộ';
    }

    const usePerSizePricing = !isEditMode && overrideSizePricing && formData.sizes.length > 1;

    if (!usePerSizePricing) {
      if (!formData.pricePerWeld || parseFloat(formData.pricePerWeld) < 0) {
        newErrors.pricePerWeld = 'Giá mỗi mối hàn phải lớn hơn hoặc bằng 0';
      }

      if (formData.weldsPerItem === '' || parseInt(formData.weldsPerItem) < 0) {
        newErrors.weldsPerItem = 'Số mối hàn trên 1 sản phẩm phải lớn hơn hoặc bằng 0';
      }
    } else {
      formData.sizes.forEach((size) => {
        const spec = sizeSpecs[size];
        const price = spec?.pricePerWeld ?? '';
        const welds = spec?.weldsPerItem ?? '';
        if (price === '' || parseFloat(price) < 0) {
          newErrors[`price-${size}`] = `Giá mối cỡ ${size} phải lớn hơn hoặc bằng 0`;
        }
        if (welds === '' || parseInt(welds, 10) < 0) {
          newErrors[`welds-${size}`] = `Số mối cỡ ${size} phải lớn hơn hoặc bằng 0`;
        }
      });
    }

    if (formData.totalQuantity === '' || parseInt(formData.totalQuantity) < 0) {
      newErrors.totalQuantity = 'Tổng số lượng hàng phải lớn hơn hoặc bằng 0';
    }

    if (formData.weight !== '' && (isNaN(parseFloat(formData.weight)) || parseFloat(formData.weight) < 0)) {
      newErrors.weight = 'Cân nặng phải lớn hơn hoặc bằng 0';
    }

    if (
      formData.maxOvertimeQuantity === '' ||
      !Number.isInteger(Number(formData.maxOvertimeQuantity)) ||
      parseInt(formData.maxOvertimeQuantity, 10) < 0
    ) {
      newErrors.maxOvertimeQuantity = 'Số lượng được tăng ca phải là số nguyên lớn hơn hoặc bằng 0';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    if (submitLockRef.current) {
      return;
    }
    submitLockRef.current = true;

    try {
      setPhotoError('');
      if (isEditMode && workItem) {
        if (!updatedRef.current) {
          const submitData: UpdateWorkItemDto = {
            description: formData.description.trim() || undefined,
            shape: formData.shape || undefined,
            difficultyLevel: formData.difficultyLevel,
            pricePerWeld: parseFloat(formData.pricePerWeld),
            totalQuantity: parseInt(formData.totalQuantity),
            weldsPerItem: parseInt(formData.weldsPerItem),
            estimatedDeliveryDate: formData.estimatedDeliveryDate || undefined,
            weight: formData.weight !== '' ? parseFloat(formData.weight) : undefined,
            maxOvertimeQuantity: parseInt(formData.maxOvertimeQuantity, 10),
            fulfillmentType: formData.fulfillmentType as 'customer' | 'internal',
            customerId: formData.fulfillmentType === 'customer' ? formData.customerId || null : null,
            mainEmployeeId: formData.mainEmployeeId || null,
          };
          await dispatch(updateWorkItem({ id: workItem.id, data: submitData })).unwrap();
          updatedRef.current = true;
        }
        if (pendingPhotos.length > 0) {
          setIsSavingPhotos(true);
          await uploadPendingPhotos([workItem.id]);
        }
        onSuccess('update');
      } else {
        if (!createdIdsRef.current) {
          const usePerSizePricing = overrideSizePricing && formData.sizes.length > 1;
          const resolvedSizeSpecs = formData.sizes.map((size) => ({
            size,
            pricePerWeld: usePerSizePricing
              ? parseFloat(sizeSpecs[size]?.pricePerWeld ?? '')
              : parseFloat(formData.pricePerWeld),
            weldsPerItem: usePerSizePricing
              ? parseInt(sizeSpecs[size]?.weldsPerItem ?? '', 10)
              : parseInt(formData.weldsPerItem, 10),
            totalQuantity: parseInt(formData.totalQuantity, 10),
            maxOvertimeQuantity: parseInt(formData.maxOvertimeQuantity, 10),
          }));
          const submitData: CreateWorkItemDto = {
            description: formData.description.trim() || undefined,
            shape: formData.shape || undefined,
            sizes: formData.sizes,
            existingSequence: mode === 'existing' && selectedSequence ? selectedSequence.sequence : undefined,
            difficultyLevel: formData.difficultyLevel,
            pricePerWeld: resolvedSizeSpecs[0]?.pricePerWeld ?? parseFloat(formData.pricePerWeld),
            totalQuantity: parseInt(formData.totalQuantity),
            weldsPerItem: resolvedSizeSpecs[0]?.weldsPerItem ?? parseInt(formData.weldsPerItem),
            estimatedDeliveryDate: formData.estimatedDeliveryDate || undefined,
            weight: formData.weight !== '' ? parseFloat(formData.weight) : undefined,
            maxOvertimeQuantity: parseInt(formData.maxOvertimeQuantity, 10),
            sizeSpecs: resolvedSizeSpecs,
            fulfillmentType: formData.fulfillmentType as 'customer' | 'internal',
            customerId: formData.fulfillmentType === 'customer' ? formData.customerId || undefined : undefined,
            mainEmployeeId: formData.mainEmployeeId || undefined,
          };
          const created = await dispatch(createWorkItem(submitData)).unwrap();
          createdIdsRef.current = created.map((item) => item.id);
        }
        if (pendingPhotos.length > 0 && createdIdsRef.current) {
          setIsSavingPhotos(true);
          await uploadPendingPhotos(createdIdsRef.current);
        }
        onSuccess('create');
      }
    } catch (error: any) {
      const message = error?.response?.data?.message || error.message || 'Có lỗi xảy ra khi lưu sản phẩm';
      if (createdIdsRef.current || updatedRef.current) {
        setPhotoError(`Sản phẩm đã lưu nhưng ảnh chưa lên Silo. Bấm lưu lại để gửi ảnh. ${message}`);
      } else {
        setErrors({ submit: message });
      }
    } finally {
      setIsSavingPhotos(false);
      submitLockRef.current = false;
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;

    if (name === 'overtimeRatioDivisor') {
      const nextRatio = value as OvertimeRatioDivisor;
      setOvertimeRatioDivisor(nextRatio);
      if (nextRatio === 'custom') {
        setMaxOvertimeTouched(true);
      } else {
        setMaxOvertimeTouched(false);
        setFormData((prev) => ({
          ...prev,
          maxOvertimeQuantity: calcMaxOvertimeFromRatio(prev.totalQuantity, nextRatio),
        }));
      }
      return;
    }

    setFormData((prev) => {
      const next = { ...prev, [name]: value };
      if (name === 'totalQuantity' && !maxOvertimeTouched && overtimeRatioDivisor !== 'custom') {
        next.maxOvertimeQuantity = calcMaxOvertimeFromRatio(value, overtimeRatioDivisor);
      }
      if (overrideSizePricing && (name === 'pricePerWeld' || name === 'weldsPerItem')) {
        setSizeSpecs((specs) => {
          const updated = { ...specs };
          prev.sizes.forEach((size) => {
            const current = updated[size] || { pricePerWeld: prev.pricePerWeld, weldsPerItem: prev.weldsPerItem };
            updated[size] = {
              pricePerWeld:
                name === 'pricePerWeld' && (current.pricePerWeld === '' || current.pricePerWeld === prev.pricePerWeld)
                  ? value
                  : current.pricePerWeld,
              weldsPerItem:
                name === 'weldsPerItem' && (current.weldsPerItem === '' || current.weldsPerItem === prev.weldsPerItem)
                  ? value
                  : current.weldsPerItem,
            };
          });
          return updated;
        });
      }
      return next;
    });
    if (name === 'maxOvertimeQuantity') {
      setMaxOvertimeTouched(true);
      setOvertimeRatioDivisor('custom');
    }
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  // Nhân viên đang làm việc (giữ lại người đang chọn dù đã nghỉ), sắp theo Tên
  const mainEmployeeOptions = employees
    .filter((employee) => employee.status !== EmployeeStatus.INACTIVE || employee.id === formData.mainEmployeeId)
    .slice()
    .sort((a, b) => (a.lastName || '').localeCompare(b.lastName || '', 'vi') || (a.firstName || '').localeCompare(b.firstName || '', 'vi'));
  const selectedMainEmployee = employees.find((employee) => employee.id === formData.mainEmployeeId);
  const mainWorkerLabel = selectedMainEmployee ? formatEmployeeDisplayName(selectedMainEmployee) : '';
  const usePerSizePricing = !isEditMode && overrideSizePricing && formData.sizes.length > 1;
  const customerOptions = customers.filter(
    (customer) => customer.isActive || customer.id === formData.customerId
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {errors.submit && (
        <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-sm text-red-800 dark:text-red-300">
          {errors.submit}
        </div>
      )}

      {/* Description and Shape - Mobile optimized */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm sm:text-base font-medium text-gray-700 dark:text-gray-300 mb-2">
            Chú thích
            <span className="text-xs text-gray-500 dark:text-gray-400 ml-1">(Tùy chọn)</span>
          </label>
          <input
            type="text"
            name="description"
            value={formData.description}
            onChange={handleChange}
            placeholder="VD: Con Thỏ, Con Gà..."
            className="w-full px-4 py-3 text-base border-2 border-gray-300/80 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
          />
        </div>

        <div>
          <label className="block text-sm sm:text-base font-medium text-gray-700 dark:text-gray-300 mb-2">
            Hình dáng
            <span className="text-xs text-gray-500 dark:text-gray-400 ml-1">(Tùy chọn)</span>
          </label>
          <select
            name="shape"
            value={formData.shape}
            onChange={handleChange}
            className="w-full min-h-11 px-4 py-3 text-base border-2 border-gray-300/80 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all appearance-none"
          >
            <option value="">-- Không chọn --</option>
            <option value="Tròn">Tròn</option>
            <option value="Vuông">Vuông</option>
            <option value="Chữ nhật">Chữ nhật</option>
            <option value="Khác">Khác</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm sm:text-base font-medium text-gray-700 dark:text-gray-300 mb-2">
          Người làm chính
          <span className="text-xs text-gray-500 dark:text-gray-400 ml-1">(Tùy chọn)</span>
        </label>
        <select
          name="mainEmployeeId"
          value={formData.mainEmployeeId}
          onChange={handleChange}
          className="w-full min-h-11 px-4 py-3 text-base border-2 border-gray-300/80 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all appearance-none"
        >
          <option value="">-- Không chọn --</option>
          {mainEmployeeOptions.map((employee) => (
            <option key={employee.id} value={employee.id}>
              {formatEmployeeDisplayName(employee)} ({employee.employeeId})
            </option>
          ))}
        </select>
        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          Tên người này sẽ hiện sau tên sản phẩm, ví dụ: Mã: 261210D Quây cây - {mainWorkerLabel || 'Vũ Khang'}
        </p>
      </div>

      {/* STT Selection Mode - Only in create mode */}
      {!isEditMode && (
        <div className="border-2 border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-gray-50 dark:bg-gray-800/50">
          <label className="block text-sm sm:text-base font-medium text-gray-700 dark:text-gray-300 mb-3">
            Chọn cách tạo mã sản phẩm
          </label>
          
          {/* Radio: New STT */}
          <label className="flex items-center gap-3 p-3 border-2 rounded-lg cursor-pointer mb-2 bg-white dark:bg-gray-800 hover:border-blue-300 dark:hover:border-blue-700 transition-colors">
            <input
              type="radio"
              checked={mode === 'new'}
              onChange={() => {
                setMode('new');
                setSelectedSequence(null);
                setFormData(prev => ({ ...prev, sizes: [] }));
              }}
              className="w-5 h-5 text-blue-600"
            />
            <span className="text-sm sm:text-base font-medium text-gray-700 dark:text-gray-300">Tạo STT mới</span>
          </label>
          
          {/* Radio: Existing STT */}
          <label className="flex items-center gap-3 p-3 border-2 rounded-lg cursor-pointer bg-white dark:bg-gray-800 hover:border-blue-300 dark:hover:border-blue-700 transition-colors">
            <input
              type="radio"
              checked={mode === 'existing'}
              onChange={() => {
                setMode('existing');
                setFormData(prev => ({ ...prev, sizes: [] }));
              }}
              className="w-5 h-5 text-blue-600"
            />
            <span className="text-sm sm:text-base font-medium text-gray-700 dark:text-gray-300">
              Thêm vào STT có sẵn
            </span>
          </label>
          
          {/* Combobox STT - Show when mode = existing */}
          {mode === 'existing' && (
            <div className="mt-3">
              {sequences.length > 0 ? (
                <Combobox
                  value={selectedSequence}
                  onChange={(seq) => {
                    setSelectedSequence(seq);
                    if (seq?.fulfillmentType) {
                      setFormData((current) => ({
                        ...current,
                        fulfillmentType: seq.fulfillmentType || '',
                        customerId: seq.fulfillmentType === 'customer' ? seq.customerId || '' : '',
                      }));
                    }
                  }}
                >
                  <div className="relative">
                    <Combobox.Input
                      className="w-full px-4 py-3 text-base border-2 border-gray-300/80 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                      displayValue={(seq: typeof selectedSequence) => {
                        if (!seq) return '';
                        const baseCode = seq.productCodes[0]?.slice(0, -1) ?? `STT ${seq.sequence}`;
                        return `${baseCode} (Đã có: ${seq.sizes.join(', ')})`;
                      }}
                      onChange={(e) => setSttSearchQuery(e.target.value)}
                      placeholder="Tìm hoặc chọn STT..."
                    />
                    <Combobox.Button className="absolute inset-y-0 right-0 flex items-center pr-3">
                      <ChevronUpDownIcon className="h-5 w-5 text-gray-400 dark:text-gray-500" />
                    </Combobox.Button>
                    
                    <Combobox.Options className="absolute z-20 mt-1 max-h-60 w-full overflow-auto rounded-lg bg-white dark:bg-gray-800 shadow-xl border-2 border-gray-200 dark:border-gray-700">
                      {sequences
                        .filter(seq => {
                          if (!sttSearchQuery) return true;
                          return seq.sequence.toString().includes(sttSearchQuery) ||
                                 seq.productCodes.some(code => code.includes(sttSearchQuery));
                        })
                        .slice(0, sttSearchQuery ? undefined : 5)
                        .map(seq => (
                          <Combobox.Option
                            key={seq.sequence}
                            value={seq}
                            className={({ active }) => `
                              px-4 py-3 cursor-pointer
                              ${active ? 'bg-blue-600 text-white' : 'text-gray-900 dark:text-gray-100'}
                            `}
                          >
                            {({ selected, active }) => (
                              <div>
                                <div className="flex items-center justify-between">
                                  <span className="font-semibold">{seq.productCodes[0]?.slice(0, -1) ?? `STT ${seq.sequence}`}</span>
                                  {selected && (
                                    <CheckIcon className={`w-5 h-5 ${active ? 'text-white' : 'text-blue-600'}`} />
                                  )}
                                </div>
                                <div className={`text-xs mt-0.5 ${active ? 'text-white/90' : 'text-gray-500 dark:text-gray-400'}`}>
                                  Đã có: {seq.sizes.join(', ')}
                                </div>
                                {(seq.description || seq.shape) && (
                                  <div className={`text-xs mt-0.5 ${active ? 'text-white/75' : 'text-gray-400 dark:text-gray-500'}`}>
                                    {seq.description} {seq.shape}
                                  </div>
                                )}
                              </div>
                            )}
                          </Combobox.Option>
                        ))
                      }
                      {!sttSearchQuery && sequences.length > 5 && (
                        <div className="px-4 py-2 text-xs text-gray-500 dark:text-gray-400 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
                          ... và {sequences.length - 5} STT nữa (dùng tìm kiếm)
                        </div>
                      )}
                    </Combobox.Options>
                  </div>
                </Combobox>
              ) : (
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-3 p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
                  Chưa có sản phẩm nào trong tháng này. Vui lòng chọn "Tạo STT mới".
                </p>
              )}
              {errors.sequence && (
                <p className="mt-2 text-sm text-red-600 dark:text-red-400">{errors.sequence}</p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Sizes - Large touch-friendly checkboxes */}
      {!isEditMode && (
        <div>
          <label className="block text-sm sm:text-base font-medium text-gray-700 dark:text-gray-300 mb-2">
            Cỡ sản phẩm
            <span className="text-red-500 dark:text-red-400 ml-1">*</span>
          </label>
          
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {['A', 'B', 'C', 'D', 'E', 'F'].map(size => {
              // Check if this size already exists in selected STT
              const existingSizes = mode === 'existing' && selectedSequence ? selectedSequence.sizes : [];
              const isDisabled = existingSizes.includes(size);
              
              return (
                <label 
                  key={size} 
                  className={`
                    flex items-center justify-center gap-3 p-4 border-2 rounded-lg transition-all
                    ${isDisabled 
                      ? 'opacity-50 cursor-not-allowed bg-gray-100 dark:bg-gray-700/50 border-gray-200 dark:border-gray-600' 
                      : 'cursor-pointer hover:border-blue-300 dark:hover:border-blue-700'
                    }
                    ${formData.sizes.includes(size) && !isDisabled
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 shadow-sm'
                      : !isDisabled && 'border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800'
                    }
                  `}
                >
                  <input
                    type="checkbox"
                    disabled={isDisabled}
                    checked={formData.sizes.includes(size)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setFormData(prev => ({ ...prev, sizes: [...prev.sizes, size] }));
                        setSizeSpecs(prev => ({
                          ...prev,
                          [size]: {
                            pricePerWeld: formData.pricePerWeld,
                            weldsPerItem: formData.weldsPerItem,
                          },
                        }));
                      } else {
                        setFormData(prev => {
                          const nextSizes = prev.sizes.filter(s => s !== size);
                          if (nextSizes.length < 2) {
                            setOverrideSizePricing(false);
                          }
                          return { ...prev, sizes: nextSizes };
                        });
                        setSizeSpecs(prev => {
                          const next = { ...prev };
                          delete next[size];
                          return next;
                        });
                      }
                      if (errors.sizes) {
                        setErrors(prev => ({ ...prev, sizes: '' }));
                      }
                    }}
                    className="w-5 h-5 text-blue-600 border-gray-300 dark:border-gray-600 rounded focus:ring-blue-500 focus:ring-offset-0 disabled:cursor-not-allowed"
                  />
                  <span className={`text-base sm:text-lg font-semibold ${isDisabled ? 'text-gray-400 dark:text-gray-500' : 'text-gray-700 dark:text-gray-300'}`}>
                    {size} {isDisabled && <span className="text-xs">(Đã có)</span>}
                  </span>
                </label>
              );
            })}
          </div>
          
          {errors.sizes && (
            <p className="mt-2 text-sm text-red-600 dark:text-red-400">{errors.sizes}</p>
          )}
          
          {/* Preview of products to be created */}
          {formData.sizes.length > 0 && (
            <div className="mt-3 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
              <p className="text-xs sm:text-sm font-medium text-blue-900 dark:text-blue-200 mb-1.5">
                Sẽ tạo {formData.sizes.length} sản phẩm:
              </p>
              <div className="space-y-1">
                {formData.sizes.slice(0, 3).map((size) => {
                  // All sizes share the same STT (sequence number)
                  const previewParts = [`Mã: YYMM1${size}`];
                  if (formData.description?.trim()) previewParts.push(formData.description.trim());
                  if (formData.shape && formData.shape !== '') previewParts.push(formData.shape);
                  
                  return (
                    <p key={size} className="text-xs sm:text-sm text-blue-700 dark:text-blue-300">
                      • {previewParts.join(' ')}{mainWorkerLabel ? ` - ${mainWorkerLabel}` : ''}
                    </p>
                  );
                })}
                {formData.sizes.length > 3 && (
                  <p className="text-xs text-blue-600 dark:text-blue-400">
                    ... và {formData.sizes.length - 3} sản phẩm nữa
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Edit mode: show current size (read-only) */}
      {isEditMode && workItem?.size && (
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Cỡ sản phẩm
          </label>
          <div className="px-4 py-3 bg-gray-100 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg">
            <span className="text-base font-medium text-gray-700 dark:text-gray-300">
              {workItem.size} <span className="text-xs text-gray-500 dark:text-gray-400">(Không thể thay đổi)</span>
            </span>
          </div>
        </div>
      )}

      {!isEditMode && formData.sizes.length > 1 && (
        <div className="rounded-lg border border-gray-200 dark:border-gray-700 p-3 sm:p-4">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={overrideSizePricing}
              onChange={(e) => {
                const checked = e.target.checked;
                setOverrideSizePricing(checked);
                if (checked) {
                  setSizeSpecs(() => {
                    const next: Record<string, { pricePerWeld: string; weldsPerItem: string }> = {};
                    formData.sizes.forEach((size) => {
                      next[size] = {
                        pricePerWeld: formData.pricePerWeld,
                        weldsPerItem: formData.weldsPerItem,
                      };
                    });
                    return next;
                  });
                }
              }}
              className="mt-1 w-5 h-5 text-blue-600 border-gray-300 dark:border-gray-600 rounded focus:ring-blue-500"
            />
            <span>
              <span className="block text-sm sm:text-base font-medium text-gray-700 dark:text-gray-300">
                Một số cỡ khác giá hoặc số mối
              </span>
              <span className="mt-1 block text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                Bật ô này để nhập giá và số mối riêng cho từng cỡ, không cần nhập thêm ô chung.
              </span>
            </span>
          </label>
          {overrideSizePricing && (
          <div className="mt-3 space-y-3">
            {formData.sizes.map((size) => (
              <div key={size} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div className="text-sm font-semibold text-gray-800 dark:text-gray-200 sm:pb-3">Cỡ {size}</div>
                <Input
                  label="Giá mỗi mối hàn (₫)"
                  type="number"
                  name={`price-${size}`}
                  value={sizeSpecs[size]?.pricePerWeld ?? formData.pricePerWeld}
                  onChange={(e) => {
                    const value = e.target.value;
                    setSizeSpecs((prev) => ({
                      ...prev,
                      [size]: { pricePerWeld: value, weldsPerItem: prev[size]?.weldsPerItem ?? '' },
                    }));
                    if (errors[`price-${size}`]) {
                      setErrors((prev) => ({ ...prev, [`price-${size}`]: '' }));
                    }
                  }}
                  error={errors[`price-${size}`]}
                  required
                  step="0.01"
                  min="0"
                />
                <Input
                  label="Số mối hàn trên 1 sản phẩm"
                  type="number"
                  name={`welds-${size}`}
                  value={sizeSpecs[size]?.weldsPerItem ?? formData.weldsPerItem}
                  onChange={(e) => {
                    const value = e.target.value;
                    setSizeSpecs((prev) => ({
                      ...prev,
                      [size]: { pricePerWeld: prev[size]?.pricePerWeld ?? '', weldsPerItem: value },
                    }));
                    if (errors[`welds-${size}`]) {
                      setErrors((prev) => ({ ...prev, [`welds-${size}`]: '' }));
                    }
                  }}
                  error={errors[`welds-${size}`]}
                  required
                  step="1"
                  min="0"
                />
              </div>
            ))}
          </div>
          )}
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
          Loại hàng
          <span className="text-red-500 dark:text-red-400 ml-1">*</span>
        </label>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setFormData((current) => ({ ...current, fulfillmentType: 'customer' }))}
            className={`min-h-11 rounded-lg border text-sm font-semibold ${
              formData.fulfillmentType === 'customer'
                ? 'border-blue-600 bg-blue-600 text-white'
                : 'border-gray-200 bg-white text-gray-700 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200'
            }`}
          >
            Khách ngoài
          </button>
          <button
            type="button"
            onClick={() => setFormData((current) => ({ ...current, fulfillmentType: 'internal', customerId: '' }))}
            className={`min-h-11 rounded-lg border text-sm font-semibold ${
              formData.fulfillmentType === 'internal'
                ? 'border-blue-600 bg-blue-600 text-white'
                : 'border-gray-200 bg-white text-gray-700 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200'
            }`}
          >
            Nội bộ
          </button>
        </div>
        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          Khách ngoài là trả khung cho khách. Nội bộ là chuyển khung sang xưởng thủ công.
        </p>
        {errors.fulfillmentType && (
          <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.fulfillmentType}</p>
        )}
        {formData.fulfillmentType === 'customer' && (
          <div className="mt-3">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              Tên khách
              <span className="text-xs text-gray-500 dark:text-gray-400 ml-1">(Tùy chọn)</span>
            </label>
            <select
              name="customerId"
              value={formData.customerId}
              onChange={handleChange}
              className="w-full min-h-11 px-3 py-2.5 text-base sm:text-sm border rounded-lg bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 border-gray-200 dark:border-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent transition-all"
            >
              <option value="">-- Chọn khách --</option>
              {customerOptions.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.name}{customer.isActive ? '' : ' (ngưng dùng)'}
                </option>
              ))}
            </select>
            {customerOptions.length === 0 && (
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Chưa có khách. Thêm khách ở tab Khách trong Xưởng sắt.
              </p>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
            Độ khó
            <span className="text-red-500 dark:text-red-400 ml-1">*</span>
          </label>
          <select
            name="difficultyLevel"
            value={formData.difficultyLevel}
            onChange={handleChange}
            className={`w-full min-h-11 px-3 py-2.5 text-base sm:text-sm border rounded-lg bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent transition-all ${
              errors.difficultyLevel ? 'border-red-500 dark:border-red-400' : 'border-gray-200 dark:border-gray-600'
            }`}
          >
            <option value="dễ">Dễ</option>
            <option value="trung bình">Trung bình</option>
            <option value="khó">Khó</option>
          </select>
          {errors.difficultyLevel && (
            <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.difficultyLevel}</p>
          )}
        </div>

        {!usePerSizePricing && (
        <div>
          <Input
            label="Giá mỗi mối hàn (₫)"
            type="number"
            name="pricePerWeld"
            value={formData.pricePerWeld}
            onChange={handleChange}
            error={errors.pricePerWeld}
            required
            step="0.01"
            min="0"
          />
        </div>
        )}

        <div>
          <Input
            label="Tổng số lượng hàng cần làm"
            type="number"
            name="totalQuantity"
            value={formData.totalQuantity}
            onChange={handleChange}
            error={errors.totalQuantity}
            required
            step="1"
            min="0"
          />
        </div>

        {!usePerSizePricing && (
        <div>
          <Input
            label="Số mối hàn trên 1 sản phẩm"
            type="number"
            name="weldsPerItem"
            value={formData.weldsPerItem}
            onChange={handleChange}
            error={errors.weldsPerItem}
            required
            step="1"
            min="0"
          />
        </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
            Tỷ lệ tăng ca mặc định
          </label>
          <select
            name="overtimeRatioDivisor"
            value={overtimeRatioDivisor}
            onChange={handleChange}
            className="w-full min-h-11 px-3 py-2.5 text-base sm:text-sm border rounded-lg bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 border-gray-200 dark:border-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent transition-all"
          >
            {OVERTIME_RATIO_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Chọn 1/3, 1/4, 1/5... để tự tính số lượng được tăng ca. Có thể sửa số lượng bên dưới.
          </p>
        </div>

        <div>
          <Input
            label="Số lượng được tăng ca"
            type="number"
            name="maxOvertimeQuantity"
            value={formData.maxOvertimeQuantity}
            onChange={handleChange}
            error={errors.maxOvertimeQuantity}
            required
            step="1"
            min="0"
          />
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            {overtimeRatioDivisor === 'custom'
              ? 'Đang dùng số lượng tùy chỉnh.'
              : `Đang tính bằng 1/${overtimeRatioDivisor} tổng số lượng cần làm.`}
          </p>
        </div>

        <div>
          <Input
            label="Ngày ước tính cần xuất hàng"
            type="date"
            name="estimatedDeliveryDate"
            value={formData.estimatedDeliveryDate}
            onChange={handleChange}
            error={errors.estimatedDeliveryDate}
          />
        </div>

        <div>
          <Input
            label="Cân nặng (kg)"
            type="number"
            name="weight"
            value={formData.weight}
            onChange={handleChange}
            error={errors.weight}
            step="0.01"
            min="0"
          />
        </div>
      </div>

      <ProductPhotoPicker
        existing={existingPhotos}
        pending={pendingPhotos}
        disabled={isSubmitting || isSavingPhotos}
        onPendingChange={setPendingPhotos}
        onRemoveExisting={isEditMode ? (id) => void handleRemoveExistingPhoto(id) : undefined}
        error={photoError}
      />

      {/* Submit buttons - Mobile optimized */}
      <div className="sticky bottom-0 z-10 -mx-3 mt-2 flex flex-col-reverse gap-2 border-t border-gray-200 bg-white/95 px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur dark:border-gray-700 dark:bg-gray-800/95 sm:static sm:mx-0 sm:flex-row sm:justify-end sm:border-0 sm:bg-transparent sm:px-0 sm:pb-0 sm:pt-6">
        <Button 
          type="button" 
          variant="outline" 
          onClick={onCancel} 
          className="w-full sm:w-auto py-3 text-base font-semibold"
        >
          Hủy
        </Button>
        <Button 
          type="submit" 
          isLoading={isSubmitting || isSavingPhotos}
          disabled={isSubmitting || isSavingPhotos || (!isEditMode && formData.sizes.length === 0 && !createdIdsRef.current)}
          className="w-full sm:w-auto py-3 text-base font-semibold"
        >
          {isEditMode 
            ? 'Cập nhật' 
            : `Thêm ${formData.sizes.length > 0 ? formData.sizes.length + ' ' : ''}sản phẩm`
          }
        </Button>
      </div>
    </form>
  );
};

