import { useState, useEffect, Fragment, useMemo, useRef } from 'react';
import type { FormEvent } from 'react';
import { Dialog, Transition, Combobox } from '@headlessui/react';
import { ExclamationTriangleIcon, ChevronUpDownIcon, CheckIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import {
  fetchWorkTypes,
  fetchWorkItems,
  createWorkRecord,
  updateWorkRecord,
  fetchOvertimeConfigByWorkTypeId,
  fetchTotalQuantityMadeByWorkItem,
  fetchTotalHoursWorkedInDay,
} from '../../store/slices/workSlice';
import { fetchEmployees, fetchCurrentEmployee } from '../../store/slices/employeeSlice';
import type {
  CreateWorkRecordDto,
  UpdateWorkRecordDto,
  WorkRecordResponse,
} from '../../types/work.types';
import type { EmployeeResponse } from '../../types/employee.types';
import { CalculationType } from '../../types/work.types';
import { Input } from '../common/Input';
import { Button } from '../common/Button';

interface WorkRecordFormProps {
  workRecord?: WorkRecordResponse | null;
  onCancel: () => void;
  onSuccess: () => void;
  isEmployee?: boolean;
}

export const WorkRecordForm = ({ workRecord, onCancel, onSuccess, isEmployee = false }: WorkRecordFormProps) => {
  const dispatch = useAppDispatch();
  const { workTypes, workItems, overtimeConfigs, isLoadingCreate, isLoadingUpdate } = useAppSelector(
    (state) => state.work
  );
  const { employees, currentEmployee } = useAppSelector((state) => state.employees);
  const { user } = useAppSelector((state) => state.auth);

  const isEditMode = !!workRecord;
  const isSubmitting = isEditMode ? isLoadingUpdate : isLoadingCreate;
  const submitLockRef = useRef(false);

  const [formData, setFormData] = useState({
    employeeId: '',
    workDate: new Date().toISOString().split('T')[0],
    workTypeId: '',
    workItemId: '',
    quantity: '',
    unitPrice: '',
    isOvertime: false,
    overtimeQuantity: '',
    overtimeHours: '',
    notes: '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [selectedWorkType, setSelectedWorkType] = useState<CalculationType | null>(null);
  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeResponse | null>(null);
  const [selectedWorkItem, setSelectedWorkItem] = useState<any>(null);
  const [overtimeConfig, setOvertimeConfig] = useState<any>(null);
  const [totalQuantityMade, setTotalQuantityMade] = useState<number>(0);
  const [totalOvertimeQuantityMade, setTotalOvertimeQuantityMade] = useState<number>(0);
  const [totalHoursWorked, setTotalHoursWorked] = useState<number>(0);
  const [showQuantityExceedModal, setShowQuantityExceedModal] = useState(false);
  const [workItemSearchQuery, setWorkItemSearchQuery] = useState('');
  const [employeeSearchQuery, setEmployeeSearchQuery] = useState('');

  useEffect(() => {
    dispatch(fetchWorkTypes());
    // Only fetch employees if not employee (employee doesn't need full list)
    if (!isEmployee) {
      dispatch(fetchEmployees({ filters: {}, pagination: { page: 1, pageSize: 1000 }, sort: {} }));
    } else if (isEmployee && user?.employeeId && !workRecord) {
      // Fetch current employee info to get position for auto-selecting work type
      dispatch(fetchCurrentEmployee());
    }
  }, [dispatch, isEmployee, user, workRecord]);

  // Auto-set employeeId and workTypeId for employee users when creating new record
  useEffect(() => {
    if (isEmployee && user?.employeeId && !workRecord) {
      // For employee, set employeeId directly without needing employees list
      if (!formData.employeeId) {
        setFormData((prev) => ({ ...prev, employeeId: user.employeeId! }));
      }
      
      // Use currentEmployee if available (fetched via fetchCurrentEmployee)
      const employee: EmployeeResponse | null = currentEmployee || (employees.length > 0 ? employees.find((emp) => emp.id === user.employeeId) || null : null);
      
      if (employee) {
        setSelectedEmployee(employee);
        setEmployeeSearchQuery(`${employee.firstName} ${employee.lastName} - ${employee.department}`);
        
        // Auto-select work type based on employee position
        // Only auto-select if workTypeId is not already set and work types are loaded
        if (!formData.workTypeId && workTypes.length > 0 && employee.position) {
          // Find work type that matches employee position (case-insensitive)
          const matchingWorkType = workTypes.find(
            (wt) => wt.name.toLowerCase().trim() === employee.position.toLowerCase().trim()
          );
          
          if (matchingWorkType) {
            setFormData((prev) => ({ ...prev, workTypeId: matchingWorkType.id }));
          }
        }
      } else if (user.employeeId && !selectedEmployee && currentEmployee) {
        // If currentEmployee was just fetched, set it
        setSelectedEmployee(currentEmployee);
        setEmployeeSearchQuery(`${currentEmployee.firstName} ${currentEmployee.lastName} - ${currentEmployee.department}`);
        
        // Auto-select work type based on employee position
        if (!formData.workTypeId && workTypes.length > 0 && currentEmployee.position) {
          const matchingWorkType = workTypes.find(
            (wt) => wt.name.toLowerCase().trim() === currentEmployee.position.toLowerCase().trim()
          );
          
          if (matchingWorkType) {
            setFormData((prev) => ({ ...prev, workTypeId: matchingWorkType.id }));
          }
        }
      }
    }
  }, [isEmployee, user, employees, currentEmployee, workRecord, formData.employeeId, formData.workTypeId, workTypes, selectedEmployee]);

  useEffect(() => {
    if (workRecord) {
      setFormData({
        employeeId: workRecord.employeeId,
        workDate: workRecord.workDate.split('T')[0],
        workTypeId: workRecord.workTypeId,
        workItemId: workRecord.workItemId || '',
        quantity: workRecord.quantity.toString(),
        unitPrice: workRecord.unitPrice.toString(),
        isOvertime: workRecord.isOvertime || false,
        overtimeQuantity: workRecord.overtimeQuantity?.toString() || '',
        overtimeHours: workRecord.overtimeHours?.toString() || '',
        notes: workRecord.notes || '',
      });
      const workType = workTypes.find((wt) => wt.id === workRecord.workTypeId);
      if (workType) {
        setSelectedWorkType(workType.calculationType);
      }
      // Set selected employee for edit mode
      const employee = employees.find((emp) => emp.id === workRecord.employeeId);
      if (employee) {
        setSelectedEmployee(employee);
        setEmployeeSearchQuery(`${employee.firstName} ${employee.lastName} - ${employee.department}`);
      } else {
        setEmployeeSearchQuery('');
      }
      // Set selected work item for edit mode
      if (workRecord.workItemId) {
        const item = workItems.find((i) => i.id === workRecord.workItemId);
        if (item) {
          setSelectedWorkItem(item);
          setWorkItemSearchQuery(item.name);
        }
      } else {
        setSelectedWorkItem(null);
        setWorkItemSearchQuery('');
      }
    } else {
      // For employee users, set employeeId when creating new record
      const initialEmployeeId = isEmployee && user?.employeeId ? user.employeeId : '';
      setFormData({
        employeeId: initialEmployeeId,
        workDate: new Date().toISOString().split('T')[0],
        workTypeId: '',
        workItemId: '',
        quantity: '',
        unitPrice: '',
        isOvertime: false,
        overtimeQuantity: '',
        overtimeHours: '',
        notes: '',
      });
      setSelectedWorkType(null);
      setSelectedWorkItem(null);
      setWorkItemSearchQuery('');
      setEmployeeSearchQuery('');
      
      // Set selected employee for employee users
      if (isEmployee && user?.employeeId && employees.length > 0) {
        const employee = employees.find((emp) => emp.id === user.employeeId);
        if (employee) {
          setSelectedEmployee(employee);
          setEmployeeSearchQuery(`${employee.firstName} ${employee.lastName} - ${employee.department}`);
        }
      } else {
        setSelectedEmployee(null);
      }
    }
  }, [workRecord, workTypes, employees, isEmployee, user]);

  // Effect: When employee is selected, filter and auto-select work type
  useEffect(() => {
    // Skip if in edit mode and workRecord exists (already handled in previous effect)
    if (isEditMode && workRecord) {
      return;
    }

    // For employee users, employeeId is already set, but we may not have employee info
    if (isEmployee && user?.employeeId && formData.employeeId === user.employeeId) {
      // Try to find in employees list if available
      if (employees.length > 0) {
        const employee = employees.find((emp) => emp.id === user.employeeId);
        if (employee) {
          setSelectedEmployee(employee);
          setEmployeeSearchQuery(`${employee.firstName} ${employee.lastName} - ${employee.department}`);
          
          // If only one work type in department, auto-select it
          if (!formData.workTypeId) {
            const departmentWorkTypes = workTypes.filter((wt) => wt.department === employee.department);
            if (departmentWorkTypes.length === 1) {
              setFormData((prev) => ({ ...prev, workTypeId: departmentWorkTypes[0].id }));
            }
          }
        }
      }
      // If employees list not available, form will still work without selectedEmployee
    } else if (formData.employeeId && employees.length > 0) {
      const employee = employees.find((emp) => emp.id === formData.employeeId);
      if (employee) {
        setSelectedEmployee(employee);
        setEmployeeSearchQuery(`${employee.firstName} ${employee.lastName} - ${employee.department}`);
        
        // If only one work type in department, auto-select it
        if (!formData.workTypeId) {
          const departmentWorkTypes = workTypes.filter((wt) => wt.department === employee.department);
          if (departmentWorkTypes.length === 1) {
            setFormData((prev) => ({ ...prev, workTypeId: departmentWorkTypes[0].id }));
          }
        }
      }
    } else if (!formData.employeeId) {
      setSelectedEmployee(null);
      setEmployeeSearchQuery('');
    }
  }, [formData.employeeId, employees, workTypes, isEditMode, workRecord, isEmployee, user]);

  useEffect(() => {
    if (formData.workTypeId) {
      const workType = workTypes.find((wt) => wt.id === formData.workTypeId);
      if (workType) {
        setSelectedWorkType(workType.calculationType);
        if (workType.calculationType === CalculationType.WELD_COUNT) {
          dispatch(fetchWorkItems());
        } else {
          // Reset work item when switching away from weld_count
          setFormData((prev) => ({ ...prev, workItemId: '' }));
          setSelectedWorkItem(null);
          setWorkItemSearchQuery('');
        }
        if (workType.calculationType !== CalculationType.WELD_COUNT && !formData.unitPrice) {
          setFormData((prev) => ({ ...prev, unitPrice: workType.unitPrice.toString() }));
        }
        // Fetch overtime config if weld_count or hourly
        if (workType.calculationType === CalculationType.WELD_COUNT || workType.calculationType === CalculationType.HOURLY) {
          dispatch(fetchOvertimeConfigByWorkTypeId(workType.id));
        }
      }
    } else {
      setSelectedWorkType(null);
      setOvertimeConfig(null);
      setSelectedWorkItem(null);
      setWorkItemSearchQuery('');
    }
  }, [formData.workTypeId, workTypes, dispatch]);

  // Update overtime config when it's fetched or workTypeId changes
  useEffect(() => {
    if (formData.workTypeId) {
      const config = overtimeConfigs.find((oc) => oc.workTypeId === formData.workTypeId);
      setOvertimeConfig(config || null);
    } else {
      setOvertimeConfig(null);
    }
  }, [formData.workTypeId, overtimeConfigs]);

  // Update selectedWorkItem when workItems are loaded and workItemId is set
  useEffect(() => {
    if (formData.workItemId && workItems.length > 0) {
      const item = workItems.find((i) => i.id === formData.workItemId);
      if (item) {
        setSelectedWorkItem(item);
        setWorkItemSearchQuery(item.name);
      }
    } else if (!formData.workItemId) {
      setSelectedWorkItem(null);
      setWorkItemSearchQuery('');
    }
  }, [formData.workItemId, workItems]);

  // Fetch total quantity made when workItemId changes (for weld_count only)
  useEffect(() => {
    if (selectedWorkType === CalculationType.WELD_COUNT && formData.workItemId) {
      const excludeRecordId = isEditMode && workRecord ? workRecord.id : undefined;
      dispatch(fetchTotalQuantityMadeByWorkItem({ workItemId: formData.workItemId, excludeRecordId }))
        .unwrap()
        .then((result) => {
          setTotalQuantityMade(result.totalQuantity);
          setTotalOvertimeQuantityMade(result.totalOvertimeQuantity || 0);
        })
        .catch((error) => {
          console.error('Error fetching total quantity made:', error);
          setTotalQuantityMade(0);
          setTotalOvertimeQuantityMade(0);
        });
    } else {
      setTotalQuantityMade(0);
      setTotalOvertimeQuantityMade(0);
    }
  }, [formData.workItemId, selectedWorkType, dispatch, isEditMode, workRecord]);

  // Fetch total hours worked when employeeId, workDate, or selectedWorkType changes (for hourly only)
  useEffect(() => {
    if (selectedWorkType === CalculationType.HOURLY && formData.employeeId && formData.workDate) {
      const excludeRecordId = isEditMode && workRecord ? workRecord.id : undefined;
      dispatch(fetchTotalHoursWorkedInDay({ employeeId: formData.employeeId, workDate: formData.workDate, excludeRecordId }))
        .unwrap()
        .then((result) => {
          setTotalHoursWorked(result.totalHours);
        })
        .catch((error) => {
          console.error('Error fetching total hours worked:', error);
          setTotalHoursWorked(0);
        });
    } else {
      setTotalHoursWorked(0);
    }
  }, [formData.employeeId, formData.workDate, selectedWorkType, dispatch, isEditMode, workRecord]);

  // Real-time validation for quantity exceeding totalQuantity (only for weld_count)
  useEffect(() => {
    if (selectedWorkType === CalculationType.WELD_COUNT && selectedWorkItem && totalQuantityMade !== undefined && formData.quantity) {
      const currentQuantity = parseFloat(formData.quantity) || 0;
      const remaining = selectedWorkItem.totalQuantity - totalQuantityMade;
      
      setErrors((prev) => {
        const newErrors = { ...prev };
        
        // Check if quantity alone exceeds remaining
        if (currentQuantity > remaining) {
          // Set error in quantity field
          newErrors.quantity = `Số lượng sản phẩm (${currentQuantity} SP) vượt quá số lượng còn lại (${remaining} SP). Tổng đã làm: ${totalQuantityMade} SP / Cần làm: ${selectedWorkItem.totalQuantity} SP`;
          // Clear overtime quantity error if exists (quantity already exceeds, no need to check overtime)
          if (newErrors.overtimeQuantity && newErrors.overtimeQuantity.includes('vượt quá số lượng cần làm')) {
            delete newErrors.overtimeQuantity;
          }
        } else {
          // Quantity is OK, clear quantity error if it was the exceeded error
          if (newErrors.quantity && newErrors.quantity.includes('vượt quá số lượng còn lại')) {
            delete newErrors.quantity;
          }
          
          // If overtime is enabled, check if quantity + overtimeQuantity exceeds total
          if (formData.isOvertime && formData.overtimeQuantity) {
            const currentOvertimeQuantity = parseFloat(formData.overtimeQuantity) || 0;
            const newQuantity = currentQuantity + currentOvertimeQuantity;
            const newTotal = totalQuantityMade + newQuantity;
            const maxOvertimeQuantity =
              selectedWorkItem.maxOvertimeQuantity ?? Math.floor((selectedWorkItem.totalQuantity || 0) / 4);
            const remainingOvertime = maxOvertimeQuantity - totalOvertimeQuantityMade;
            
            if (currentOvertimeQuantity > remainingOvertime) {
              newErrors.overtimeQuantity = `Số lượng tăng ca (${currentOvertimeQuantity} SP) vượt quá số lượng được tăng ca còn lại (${Math.max(0, remainingOvertime)} SP). Đã tăng ca: ${totalOvertimeQuantityMade} SP / Cho phép: ${maxOvertimeQuantity} SP`;
            } else if (newTotal > selectedWorkItem.totalQuantity) {
              // Set error in overtimeQuantity field
              newErrors.overtimeQuantity = `Tổng số lượng (${totalQuantityMade} + ${newQuantity} = ${newTotal} SP) vượt quá số lượng cần làm (${selectedWorkItem.totalQuantity} SP). Số lượng còn lại: ${remaining} SP`;
            } else {
              // Clear overtime quantity error if valid
              if (
                newErrors.overtimeQuantity &&
                (newErrors.overtimeQuantity.includes('vượt quá số lượng cần làm') ||
                  newErrors.overtimeQuantity.includes('vượt quá số lượng được tăng ca'))
              ) {
                delete newErrors.overtimeQuantity;
              }
            }
          } else {
            // Clear overtime quantity error when overtime is unchecked or cleared
            if (
              newErrors.overtimeQuantity &&
              (newErrors.overtimeQuantity.includes('vượt quá số lượng cần làm') ||
                newErrors.overtimeQuantity.includes('vượt quá số lượng được tăng ca'))
            ) {
              delete newErrors.overtimeQuantity;
            }
          }
        }
        
        return newErrors;
      });
    } else if (!formData.quantity) {
      // Clear errors when quantity is cleared
      setErrors((prev) => {
        const newErrors = { ...prev };
        if (newErrors.quantity && newErrors.quantity.includes('vượt quá số lượng còn lại')) {
          delete newErrors.quantity;
        }
        if (
          newErrors.overtimeQuantity &&
          (newErrors.overtimeQuantity.includes('vượt quá số lượng cần làm') ||
            newErrors.overtimeQuantity.includes('vượt quá số lượng được tăng ca'))
        ) {
          delete newErrors.overtimeQuantity;
        }
        return newErrors;
      });
    }
  }, [formData.quantity, formData.overtimeQuantity, formData.isOvertime, selectedWorkType, selectedWorkItem, totalQuantityMade, totalOvertimeQuantityMade]);

  // Real-time validation for hours exceeding 24 hours per day (only for hourly)
  useEffect(() => {
    if (selectedWorkType === CalculationType.HOURLY && totalHoursWorked !== undefined && formData.quantity) {
      const currentHours = parseFloat(formData.quantity) || 0;
      const remainingHours = 24 - totalHoursWorked;
      
      setErrors((prev) => {
        const newErrors = { ...prev };
        
        // Check if hours alone exceeds remaining
        if (currentHours > remainingHours) {
          // Set error in quantity field
          newErrors.quantity = `Số giờ làm việc (${currentHours} giờ) vượt quá số giờ còn lại (${remainingHours} giờ). Tổng đã làm: ${totalHoursWorked} giờ / Tối đa: 24 giờ`;
          // Clear overtime hours error if exists (hours already exceeds, no need to check overtime)
          if (newErrors.overtimeHours && newErrors.overtimeHours.includes('vượt quá 24 giờ')) {
            delete newErrors.overtimeHours;
          }
        } else {
          // Hours is OK, clear hours error if it was the exceeded error
          if (newErrors.quantity && newErrors.quantity.includes('vượt quá số giờ còn lại')) {
            delete newErrors.quantity;
          }
          
          // If overtime is enabled, check if hours + overtimeHours exceeds 24
          if (formData.isOvertime && formData.overtimeHours) {
            const currentOvertimeHours = parseFloat(formData.overtimeHours) || 0;
            const newHours = currentHours + currentOvertimeHours;
            const newTotal = totalHoursWorked + newHours;
            
            if (newTotal > 24) {
              // Set error in overtimeHours field
              newErrors.overtimeHours = `Tổng số giờ (${totalHoursWorked} + ${newHours} = ${newTotal} giờ) vượt quá 24 giờ/ngày. Số giờ còn lại: ${remainingHours} giờ`;
            } else {
              // Clear overtime hours error if valid
              if (newErrors.overtimeHours && newErrors.overtimeHours.includes('vượt quá 24 giờ')) {
                delete newErrors.overtimeHours;
              }
            }
          } else {
            // Clear overtime hours error when overtime is unchecked or cleared
            if (newErrors.overtimeHours && newErrors.overtimeHours.includes('vượt quá 24 giờ')) {
              delete newErrors.overtimeHours;
            }
          }
        }
        
        return newErrors;
      });
    } else if (!formData.quantity && selectedWorkType === CalculationType.HOURLY) {
      // Clear errors when quantity is cleared
      setErrors((prev) => {
        const newErrors = { ...prev };
        if (newErrors.quantity && newErrors.quantity.includes('vượt quá số giờ còn lại')) {
          delete newErrors.quantity;
        }
        if (newErrors.overtimeHours && newErrors.overtimeHours.includes('vượt quá 24 giờ')) {
          delete newErrors.overtimeHours;
        }
        return newErrors;
      });
    }
  }, [formData.quantity, formData.overtimeHours, formData.isOvertime, selectedWorkType, totalHoursWorked]);

  const validateForm = (): { isValid: boolean; errors: Record<string, string> } => {
    const newErrors: Record<string, string> = {};

    // For employee users, ensure employeeId is set
    let finalEmployeeId = formData.employeeId;
    if (isEmployee && user?.employeeId) {
      finalEmployeeId = user.employeeId;
      if (!formData.employeeId) {
        setFormData((prev) => ({ ...prev, employeeId: user.employeeId! }));
      }
    }
    
    if (!finalEmployeeId && !isEmployee) {
      newErrors.employeeId = 'Nhân viên là bắt buộc';
    }

    if (!formData.workDate) {
      newErrors.workDate = 'Ngày làm việc là bắt buộc';
    }

    if (!formData.workTypeId) {
      newErrors.workTypeId = 'Loại công việc là bắt buộc';
    }

    if (selectedWorkType === CalculationType.WELD_COUNT && !formData.workItemId) {
      newErrors.workItemId = 'Sản phẩm là bắt buộc cho thợ hàn';
    }

    if (!formData.quantity || parseFloat(formData.quantity) <= 0) {
      newErrors.quantity = 'Số lượng phải lớn hơn 0';
    }
    
    // For weld_count, quantity must be a whole number >= 1
    if (selectedWorkType === CalculationType.WELD_COUNT) {
      const quantityNum = parseFloat(formData.quantity);
      if (!Number.isInteger(quantityNum) || quantityNum < 1) {
        newErrors.quantity = 'Số sản phẩm phải là số nguyên lớn hơn hoặc bằng 1';
      }
      
      // Validate total quantity doesn't exceed work item's totalQuantity
      if (selectedWorkItem && totalQuantityMade !== undefined) {
        const currentQuantity = parseFloat(formData.quantity) || 0;
        const remaining = selectedWorkItem.totalQuantity - totalQuantityMade;
        
        // First check if quantity alone exceeds remaining
        if (currentQuantity > remaining) {
          newErrors.quantity = `Số lượng sản phẩm (${currentQuantity} SP) vượt quá số lượng còn lại (${remaining} SP). Tổng đã làm: ${totalQuantityMade} SP / Cần làm: ${selectedWorkItem.totalQuantity} SP`;
        } else if (formData.isOvertime && formData.overtimeQuantity) {
          // Quantity is OK, check overtime cap and total quantity
          const currentOvertimeQuantity = parseFloat(formData.overtimeQuantity) || 0;
          const newQuantity = currentQuantity + currentOvertimeQuantity;
          const newTotal = totalQuantityMade + newQuantity;
          const maxOvertimeQuantity =
            selectedWorkItem.maxOvertimeQuantity ?? Math.floor((selectedWorkItem.totalQuantity || 0) / 4);
          const remainingOvertime = maxOvertimeQuantity - totalOvertimeQuantityMade;
          
          if (currentOvertimeQuantity > remainingOvertime) {
            newErrors.overtimeQuantity = `Số lượng tăng ca (${currentOvertimeQuantity} SP) vượt quá số lượng được tăng ca còn lại (${Math.max(0, remainingOvertime)} SP). Đã tăng ca: ${totalOvertimeQuantityMade} SP / Cho phép: ${maxOvertimeQuantity} SP`;
          } else if (newTotal > selectedWorkItem.totalQuantity) {
            newErrors.overtimeQuantity = `Tổng số lượng (${totalQuantityMade} + ${newQuantity} = ${newTotal} SP) vượt quá số lượng cần làm (${selectedWorkItem.totalQuantity} SP). Số lượng còn lại: ${remaining} SP`;
          }
        }
      }
    }

    // For hourly, validate total hours doesn't exceed 24 hours per day
    if (selectedWorkType === CalculationType.HOURLY && totalHoursWorked !== undefined) {
      const currentHours = parseFloat(formData.quantity) || 0;
      const remainingHours = 24 - totalHoursWorked;
      
      // First check if hours alone exceeds remaining
      if (currentHours > remainingHours) {
        newErrors.quantity = `Số giờ làm việc (${currentHours} giờ) vượt quá số giờ còn lại (${remainingHours} giờ). Tổng đã làm: ${totalHoursWorked} giờ / Tối đa: 24 giờ`;
      } else if (formData.isOvertime && formData.overtimeHours) {
        // Hours is OK, check if hours + overtimeHours exceeds 24
        const currentOvertimeHours = parseFloat(formData.overtimeHours) || 0;
        const newHours = currentHours + currentOvertimeHours;
        const newTotal = totalHoursWorked + newHours;
        
        if (newTotal > 24) {
          // Only set error in overtimeHours field if hours itself is OK
          newErrors.overtimeHours = `Tổng số giờ (${totalHoursWorked} + ${newHours} = ${newTotal} giờ) vượt quá 24 giờ/ngày. Số giờ còn lại: ${remainingHours} giờ`;
        }
      }
    }

    // Validate overtime fields
    if (formData.isOvertime) {
      if (selectedWorkType === CalculationType.WELD_COUNT) {
        if (!formData.overtimeQuantity || parseFloat(formData.overtimeQuantity) <= 0) {
          // Only set this error if overtimeQuantity doesn't already have an exceeded error
          if (
            !newErrors.overtimeQuantity ||
            (!newErrors.overtimeQuantity.includes('vượt quá số lượng cần làm') &&
              !newErrors.overtimeQuantity.includes('vượt quá số lượng được tăng ca'))
          ) {
            newErrors.overtimeQuantity = 'Số lượng hàng tăng ca là bắt buộc và phải lớn hơn 0';
          }
        } else {
          const overtimeQtyNum = parseFloat(formData.overtimeQuantity);
          if (!Number.isInteger(overtimeQtyNum) || overtimeQtyNum < 1) {
            if (
              !newErrors.overtimeQuantity ||
              (!newErrors.overtimeQuantity.includes('vượt quá số lượng cần làm') &&
                !newErrors.overtimeQuantity.includes('vượt quá số lượng được tăng ca'))
            ) {
              newErrors.overtimeQuantity = 'Số lượng hàng tăng ca phải là số nguyên lớn hơn hoặc bằng 1';
            }
          }
        }
      } else if (selectedWorkType === CalculationType.HOURLY) {
        if (!formData.overtimeHours || parseFloat(formData.overtimeHours) <= 0) {
          // Only set this error if overtimeHours doesn't already have an exceeded error
          if (!newErrors.overtimeHours || !newErrors.overtimeHours.includes('vượt quá 24 giờ')) {
            newErrors.overtimeHours = 'Số giờ tăng ca là bắt buộc và phải lớn hơn 0';
          }
        }
      }
    }

    setErrors(newErrors);
    return { isValid: Object.keys(newErrors).length === 0, errors: newErrors };
  };

  // Check if form has critical validation errors (quantity/hours exceeded)
  const hasCriticalErrors = useMemo(() => {
    return (
      (errors.quantity && (errors.quantity.includes('vượt quá số lượng còn lại') || errors.quantity.includes('vượt quá số giờ còn lại'))) ||
      (errors.overtimeQuantity &&
        (errors.overtimeQuantity.includes('vượt quá số lượng cần làm') ||
          errors.overtimeQuantity.includes('vượt quá số lượng được tăng ca'))) ||
      (errors.overtimeHours && errors.overtimeHours.includes('vượt quá 24 giờ'))
    );
  }, [errors]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    // Always validate form first
    const validationResult = validateForm();
    
    // Check for quantity or hours exceeded errors in validation result
    const hasQuantityExceeded = 
      (validationResult.errors.quantity && (validationResult.errors.quantity.includes('vượt quá số lượng còn lại') || validationResult.errors.quantity.includes('vượt quá số giờ còn lại'))) ||
      (validationResult.errors.overtimeQuantity &&
        (validationResult.errors.overtimeQuantity.includes('vượt quá số lượng cần làm') ||
          validationResult.errors.overtimeQuantity.includes('vượt quá số lượng được tăng ca'))) ||
      (validationResult.errors.overtimeHours && validationResult.errors.overtimeHours.includes('vượt quá 24 giờ'));

    // If there are critical errors (quantity/hours exceeded), show modal and prevent submit
    if (hasQuantityExceeded) {
      setShowQuantityExceedModal(true);
      return;
    }

    // If form is not valid (other validation errors), stop here
    if (!validationResult.isValid) {
      return;
    }

    // Double-check: Validate again to ensure no critical errors exist
    // This prevents bypassing by manipulating form state
    if (selectedWorkType === CalculationType.WELD_COUNT && selectedWorkItem && totalQuantityMade !== undefined) {
      const currentQuantity = parseFloat(formData.quantity) || 0;
      const remaining = selectedWorkItem.totalQuantity - totalQuantityMade;
      
      if (currentQuantity > remaining) {
        setErrors((prev) => ({
          ...prev,
          quantity: `Số lượng sản phẩm (${currentQuantity} SP) vượt quá số lượng còn lại (${remaining} SP). Tổng đã làm: ${totalQuantityMade} SP / Cần làm: ${selectedWorkItem.totalQuantity} SP`,
        }));
        setShowQuantityExceedModal(true);
        return;
      }
      
      if (formData.isOvertime && formData.overtimeQuantity) {
        const currentOvertimeQuantity = parseFloat(formData.overtimeQuantity) || 0;
        const newQuantity = currentQuantity + currentOvertimeQuantity;
        const newTotal = totalQuantityMade + newQuantity;
        const maxOvertimeQuantity =
          selectedWorkItem.maxOvertimeQuantity ?? Math.floor((selectedWorkItem.totalQuantity || 0) / 4);
        const remainingOvertime = maxOvertimeQuantity - totalOvertimeQuantityMade;

        if (currentOvertimeQuantity > remainingOvertime) {
          setErrors((prev) => ({
            ...prev,
            overtimeQuantity: `Số lượng tăng ca (${currentOvertimeQuantity} SP) vượt quá số lượng được tăng ca còn lại (${Math.max(0, remainingOvertime)} SP). Đã tăng ca: ${totalOvertimeQuantityMade} SP / Cho phép: ${maxOvertimeQuantity} SP`,
          }));
          setShowQuantityExceedModal(true);
          return;
        }
        
        if (newTotal > selectedWorkItem.totalQuantity) {
          setErrors((prev) => ({
            ...prev,
            overtimeQuantity: `Tổng số lượng (${totalQuantityMade} + ${newQuantity} = ${newTotal} SP) vượt quá số lượng cần làm (${selectedWorkItem.totalQuantity} SP). Số lượng còn lại: ${remaining} SP`,
          }));
          setShowQuantityExceedModal(true);
          return;
        }
      }
    }

    if (selectedWorkType === CalculationType.HOURLY && totalHoursWorked !== undefined) {
      const currentHours = parseFloat(formData.quantity) || 0;
      const remainingHours = 24 - totalHoursWorked;
      
      if (currentHours > remainingHours) {
        setErrors((prev) => ({
          ...prev,
          quantity: `Số giờ làm việc (${currentHours} giờ) vượt quá số giờ còn lại (${remainingHours} giờ). Tổng đã làm: ${totalHoursWorked} giờ / Tối đa: 24 giờ`,
        }));
        setShowQuantityExceedModal(true);
        return;
      }
      
      if (formData.isOvertime && formData.overtimeHours) {
        const currentOvertimeHours = parseFloat(formData.overtimeHours) || 0;
        const newHours = currentHours + currentOvertimeHours;
        const newTotal = totalHoursWorked + newHours;
        
        if (newTotal > 24) {
          setErrors((prev) => ({
            ...prev,
            overtimeHours: `Tổng số giờ (${totalHoursWorked} + ${newHours} = ${newTotal} giờ) vượt quá 24 giờ/ngày. Số giờ còn lại: ${remainingHours} giờ`,
          }));
          setShowQuantityExceedModal(true);
          return;
        }
      }
    }

    if (submitLockRef.current) {
      return;
    }
    submitLockRef.current = true;

    try {
      // Ensure employeeId is set for employee users
      let finalEmployeeId = formData.employeeId;
      if (isEmployee && user?.employeeId && !finalEmployeeId) {
        finalEmployeeId = user.employeeId;
      }

      const submitData: CreateWorkRecordDto | UpdateWorkRecordDto = {
        employeeId: finalEmployeeId,
        workDate: formData.workDate,
        workTypeId: formData.workTypeId,
        workItemId: selectedWorkType === CalculationType.WELD_COUNT ? formData.workItemId : undefined,
        quantity: parseFloat(formData.quantity),
        unitPrice: selectedWorkType !== CalculationType.WELD_COUNT && formData.unitPrice
          ? parseFloat(formData.unitPrice)
          : undefined,
        isOvertime: formData.isOvertime,
        overtimeQuantity: formData.isOvertime && selectedWorkType === CalculationType.WELD_COUNT && formData.overtimeQuantity
          ? parseFloat(formData.overtimeQuantity)
          : undefined,
        overtimeHours: formData.isOvertime && selectedWorkType === CalculationType.HOURLY && formData.overtimeHours
          ? parseFloat(formData.overtimeHours)
          : undefined,
        notes: formData.notes || undefined,
      };

      if (isEditMode && workRecord) {
        await dispatch(updateWorkRecord({ id: workRecord.id, data: submitData })).unwrap();
      } else {
        await dispatch(createWorkRecord(submitData as CreateWorkRecordDto)).unwrap();
      }

      onSuccess();
    } catch (error: any) {
      const message = error?.payload || error?.message || 'Có lỗi xảy ra khi lưu công việc';
      if (typeof message === 'string' && message.includes('vượt quá số lượng được tăng ca')) {
        setErrors((prev) => ({ ...prev, overtimeQuantity: message, submit: message }));
        setShowQuantityExceedModal(true);
      } else {
        setErrors({ submit: message });
      }
    } finally {
      submitLockRef.current = false;
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    
    // Handle checkbox separately
    if (type === 'checkbox') {
      setFormData((prev) => ({ ...prev, [name]: checked }));
      if (errors[name]) {
        setErrors((prev) => ({ ...prev, [name]: '' }));
      }
      
      // Reset overtime fields when isOvertime is unchecked
      if (name === 'isOvertime' && !checked) {
        setFormData((prev) => ({ ...prev, overtimeQuantity: '', overtimeHours: '' }));
        setErrors((prev) => {
          const newErrors = { ...prev };
          delete newErrors.overtimeQuantity;
          delete newErrors.overtimeHours;
          return newErrors;
        });
      }
      return;
    }
    
    // Handle other input types
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
    
    // Update selected work item when workItemId changes
    if (name === 'workItemId') {
      const item = workItems.find((i) => i.id === value);
      setSelectedWorkItem(item || null);
    }
  };

  // Filter work types based on selected employee
  const getFilteredWorkTypes = () => {
    // For employee users without selectedEmployee, show all work types (they'll filter by department from workRecord if editing)
    if (!selectedEmployee) {
      // If employee and has workRecord, try to filter by workRecord's work type department
      if (isEmployee && workRecord?.workTypeId) {
        const workType = workTypes.find((wt) => wt.id === workRecord.workTypeId);
        if (workType) {
          const departmentWorkTypes = workTypes.filter((wt) => wt.department === workType.department);
          return departmentWorkTypes.sort((a, b) => a.name.localeCompare(b.name));
        }
      }
      
      // Remove duplicates by (name, department) - defensive programming
      const uniqueMap = new Map<string, typeof workTypes[0]>();
      workTypes.forEach((wt) => {
        const key = `${wt.name.toLowerCase()}|${wt.department}`;
        if (!uniqueMap.has(key)) {
          uniqueMap.set(key, wt);
        }
      });
      return Array.from(uniqueMap.values()).sort((a, b) => {
        if (a.department !== b.department) {
          return a.department.localeCompare(b.department);
        }
        return a.name.localeCompare(b.name);
      });
    }

    // Filter by department
    let departmentWorkTypes = workTypes.filter((wt) => wt.department === selectedEmployee.department);
    
    // Remove duplicates by (name, department) - defensive programming
    const uniqueMap = new Map<string, typeof workTypes[0]>();
    departmentWorkTypes.forEach((wt) => {
      const key = `${wt.name.toLowerCase()}|${wt.department}`;
      // Keep the first one
      if (!uniqueMap.has(key)) {
        uniqueMap.set(key, wt);
      }
    });
    departmentWorkTypes = Array.from(uniqueMap.values());

    // Sort alphabetically by name
    return departmentWorkTypes.sort((a, b) => a.name.localeCompare(b.name));
  };

  // Filter work items based on search query
  const filteredWorkItems = useMemo(() => {
    if (!workItemSearchQuery.trim()) {
      return workItems;
    }
    const query = workItemSearchQuery.toLowerCase();
    return workItems.filter((item) => 
      item.name.toLowerCase().includes(query) ||
      item.difficultyLevel.toLowerCase().includes(query)
    );
  }, [workItems, workItemSearchQuery]);

  // Filter employees based on search query
  const filteredEmployees = useMemo(() => {
    if (!employeeSearchQuery.trim()) {
      return employees;
    }
    const query = employeeSearchQuery.toLowerCase();
    return employees.filter((emp) => 
      emp.firstName.toLowerCase().includes(query) ||
      emp.lastName.toLowerCase().includes(query) ||
      emp.department.toLowerCase().includes(query) ||
      emp.email.toLowerCase().includes(query)
    );
  }, [employees, employeeSearchQuery]);

  return (
    <>
    <form onSubmit={handleSubmit} className="space-y-4">
      {errors.submit && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
          {errors.submit}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {!isEmployee && (
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              Nhân viên
              <span className="text-red-500 ml-1">*</span>
            </label>
            <Combobox
            value={selectedEmployee}
            onChange={(employee: EmployeeResponse | null) => {
              if (employee) {
                setFormData((prev) => ({ ...prev, employeeId: employee.id }));
                setSelectedEmployee(employee);
                setEmployeeSearchQuery(`${employee.firstName} ${employee.lastName} - ${employee.department}`);
                // Reset work type and work item when employee changes
                setFormData((prev) => ({ ...prev, workTypeId: '', workItemId: '', unitPrice: '', isOvertime: false, overtimeQuantity: '', overtimeHours: '' }));
                setSelectedWorkType(null);
                setSelectedWorkItem(null);
                setWorkItemSearchQuery('');
                if (errors.employeeId) {
                  setErrors((prev) => ({ ...prev, employeeId: '' }));
                }
                // If only one work type in department, auto-select it
                const departmentWorkTypes = workTypes.filter((wt) => wt.department === employee.department);
                if (departmentWorkTypes.length === 1) {
                  setFormData((prev) => ({ ...prev, workTypeId: departmentWorkTypes[0].id }));
                }
              } else {
                setFormData((prev) => ({ ...prev, employeeId: '', workTypeId: '', workItemId: '', unitPrice: '', isOvertime: false, overtimeQuantity: '', overtimeHours: '' }));
                setSelectedEmployee(null);
                setEmployeeSearchQuery('');
                setSelectedWorkType(null);
                setSelectedWorkItem(null);
                setWorkItemSearchQuery('');
              }
            }}
          >
            <div className="relative">
              <div className="relative">
                <Combobox.Input
                  className={`w-full pl-10 pr-10 py-2.5 text-sm border rounded-lg bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent transition-all ${
                    errors.employeeId ? 'border-red-500 dark:border-red-400' : 'border-gray-200 dark:border-gray-600'
                  }`}
                  displayValue={(employee: EmployeeResponse | null) => 
                    employee ? `${employee.firstName} ${employee.lastName} - ${employee.department}` : ''
                  }
                  onChange={(event) => {
                    setEmployeeSearchQuery(event.target.value);
                    if (event.target.value === '') {
                      setFormData((prev) => ({ ...prev, employeeId: '', workTypeId: '', workItemId: '', unitPrice: '', isOvertime: false, overtimeQuantity: '', overtimeHours: '' }));
                      setSelectedEmployee(null);
                      setSelectedWorkType(null);
                      setSelectedWorkItem(null);
                      setWorkItemSearchQuery('');
                    }
                  }}
                  placeholder="Tìm kiếm nhân viên..."
                />
                <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-gray-500" />
                <Combobox.Button className="absolute inset-y-0 right-0 flex items-center pr-2">
                  <ChevronUpDownIcon className="h-5 w-5 text-gray-400 dark:text-gray-500" aria-hidden="true" />
                </Combobox.Button>
              </div>
              <Transition
                as={Fragment}
                leave="transition ease-in duration-100"
                leaveFrom="opacity-100"
                leaveTo="opacity-0"
                afterLeave={() => setEmployeeSearchQuery('')}
              >
                <Combobox.Options className="absolute z-10 mt-1 max-h-60 w-full overflow-auto rounded-lg bg-white py-1 text-base shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none sm:text-sm">
                  {filteredEmployees.length === 0 && employeeSearchQuery !== '' ? (
                    <div className="relative cursor-default select-none px-4 py-2 text-gray-700">
                      Không tìm thấy nhân viên nào.
                    </div>
                  ) : (
                    filteredEmployees.map((employee) => (
                      <Combobox.Option
                        key={employee.id}
                        className={({ active }) =>
                          `relative cursor-default select-none py-2 pl-10 pr-4 ${
                            active ? 'bg-blue-600 text-white' : 'text-gray-900'
                          }`
                        }
                        value={employee}
                      >
                        {({ selected, active }) => (
                          <>
                            <span className={`block truncate ${selected ? 'font-medium' : 'font-normal'}`}>
                              {employee.firstName} {employee.lastName} - {employee.department}
                            </span>
                            {selected ? (
                              <span
                                className={`absolute inset-y-0 left-0 flex items-center pl-3 ${
                                  active ? 'text-white' : 'text-blue-600'
                                }`}
                              >
                                <CheckIcon className="h-5 w-5" aria-hidden="true" />
                              </span>
                            ) : null}
                          </>
                        )}
                      </Combobox.Option>
                    ))
                  )}
                </Combobox.Options>
              </Transition>
            </div>
          </Combobox>
          {errors.employeeId && <p className="mt-1 text-xs text-red-600">{errors.employeeId}</p>}
        </div>
        )}

        <div>
          <Input
            label="Ngày làm việc"
            type="date"
            name="workDate"
            value={formData.workDate}
            onChange={handleChange}
            error={errors.workDate}
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
            Loại công việc
            <span className="text-red-500 ml-1">*</span>
            {selectedEmployee && (
              <span className="text-xs text-gray-500 dark:text-gray-400 font-normal ml-2">
                (Vị trí: {selectedEmployee.position})
              </span>
            )}
          </label>
          <select
            name="workTypeId"
            value={formData.workTypeId}
            onChange={handleChange}
            disabled={!formData.employeeId}
            className={`w-full px-3 py-2 text-sm border rounded-lg bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent transition-all ${
              errors.workTypeId ? 'border-red-500 dark:border-red-400' : 'border-gray-200 dark:border-gray-600'
            } ${!formData.employeeId ? 'bg-gray-50 dark:bg-gray-800 cursor-not-allowed' : ''}`}
          >
            <option value="">
              {!formData.employeeId 
                ? 'Chọn nhân viên trước' 
                : getFilteredWorkTypes().length === 0 
                  ? 'Không có loại công việc phù hợp' 
                  : 'Chọn loại công việc'}
            </option>
            {getFilteredWorkTypes().map((wt) => (
              <option key={wt.id} value={wt.id}>
                {wt.name} ({wt.department})
              </option>
            ))}
          </select>
          {errors.workTypeId && <p className="mt-1 text-xs text-red-600">{errors.workTypeId}</p>}
          {selectedEmployee && getFilteredWorkTypes().length === 0 && (
            <p className="mt-1 text-xs text-yellow-600">
              Không tìm thấy loại công việc nào cho phòng ban "{selectedEmployee.department}". Vui lòng tạo loại công việc mới trong phần Quản lý Loại công việc.
            </p>
          )}
        </div>

        {selectedWorkType === CalculationType.WELD_COUNT && (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                Sản phẩm
                <span className="text-red-500 ml-1">*</span>
              </label>
              <Combobox
                value={selectedWorkItem}
                onChange={(item: any) => {
                  if (item) {
                    setFormData((prev) => ({ ...prev, workItemId: item.id }));
                    setSelectedWorkItem(item);
                    setWorkItemSearchQuery(item.name);
                    if (errors.workItemId) {
                      setErrors((prev) => ({ ...prev, workItemId: '' }));
                    }
                  } else {
                    setFormData((prev) => ({ ...prev, workItemId: '' }));
                    setSelectedWorkItem(null);
                    setWorkItemSearchQuery('');
                  }
                }}
              >
                <div className="relative">
                  <div className="relative">
                    <Combobox.Input
                      className={`w-full pl-10 pr-10 py-2.5 text-sm border rounded-lg bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent transition-all ${
                        errors.workItemId ? 'border-red-500 dark:border-red-400' : 'border-gray-200 dark:border-gray-600'
                      }`}
                      displayValue={(item: any) => item ? `${item.name} (${item.difficultyLevel})` : ''}
                      onChange={(event) => {
                        setWorkItemSearchQuery(event.target.value);
                        if (event.target.value === '') {
                          setFormData((prev) => ({ ...prev, workItemId: '' }));
                          setSelectedWorkItem(null);
                        }
                      }}
                      placeholder="Tìm kiếm sản phẩm..."
                    />
                    <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-gray-500" />
                    <Combobox.Button className="absolute inset-y-0 right-0 flex items-center pr-2">
                      <ChevronUpDownIcon className="h-5 w-5 text-gray-400 dark:text-gray-500" aria-hidden="true" />
                    </Combobox.Button>
                  </div>
                  <Transition
                    as={Fragment}
                    leave="transition ease-in duration-100"
                    leaveFrom="opacity-100"
                    leaveTo="opacity-0"
                    afterLeave={() => setWorkItemSearchQuery('')}
                  >
                    <Combobox.Options className="absolute z-10 mt-1 max-h-60 w-full overflow-auto rounded-lg bg-white py-1 text-base shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none sm:text-sm">
                      {filteredWorkItems.length === 0 && workItemSearchQuery !== '' ? (
                        <div className="relative cursor-default select-none px-4 py-2 text-gray-700">
                          Không tìm thấy sản phẩm nào.
                        </div>
                      ) : (
                        filteredWorkItems.map((item) => (
                          <Combobox.Option
                            key={item.id}
                            className={({ active }) =>
                              `relative cursor-default select-none py-2 pl-10 pr-4 ${
                                active ? 'bg-blue-600 dark:bg-blue-500 text-white' : 'text-gray-900 dark:text-gray-100'
                              }`
                            }
                            value={item}
                          >
                            {({ selected, active }) => (
                              <>
                                <span className={`block truncate ${selected ? 'font-medium' : 'font-normal'}`}>
                                  {item.name} ({item.difficultyLevel})
                                </span>
                                {selected ? (
                                  <span
                                    className={`absolute inset-y-0 left-0 flex items-center pl-3 ${
                                      active ? 'text-white' : 'text-blue-600 dark:text-blue-400'
                                    }`}
                                  >
                                    <CheckIcon className="h-5 w-5" aria-hidden="true" />
                                  </span>
                                ) : null}
                              </>
                            )}
                          </Combobox.Option>
                        ))
                      )}
                    </Combobox.Options>
                  </Transition>
                </div>
              </Combobox>
              {errors.workItemId && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.workItemId}</p>}
              {selectedWorkItem && (
                <div className="mt-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-xs text-gray-600 dark:text-gray-400">
                    <span className="font-medium">Số mối hàn/SP:</span> {selectedWorkItem.weldsPerItem} mối
                  </p>
                  <p className="text-xs text-gray-600 mt-1">
                    <span className="font-medium">Giá/mối hàn:</span> {selectedWorkItem.pricePerWeld.toLocaleString('vi-VN')} ₫
                  </p>
                </div>
              )}
            </div>
          </>
        )}

        <div>
          <Input
            label={selectedWorkType === CalculationType.WELD_COUNT ? 'Số sản phẩm làm được' : selectedWorkType === CalculationType.HOURLY ? 'Số giờ' : 'Số ngày'}
            type="number"
            name="quantity"
            value={formData.quantity}
            onChange={handleChange}
            error={errors.quantity}
            required
            step="1"
            min="1"
          />
          {/* Display remaining quantity for weld_count */}
          {selectedWorkType === CalculationType.WELD_COUNT && selectedWorkItem && totalQuantityMade !== undefined && (
            <div className="mt-2 text-xs text-gray-600 dark:text-gray-400">
              <p>
                <span className="font-medium">Đã làm:</span> {totalQuantityMade.toLocaleString('vi-VN')} SP /{' '}
                <span className="font-medium">Cần làm:</span> {selectedWorkItem.totalQuantity.toLocaleString('vi-VN')} SP
              </p>
              <p className="mt-0.5">
                <span className="font-medium">Số lượng còn lại:</span>{' '}
                <span className={selectedWorkItem.totalQuantity - totalQuantityMade <= 0 ? 'text-red-600 font-semibold' : 'text-green-600 font-semibold'}>
                  {Math.max(0, selectedWorkItem.totalQuantity - totalQuantityMade).toLocaleString('vi-VN')} SP
                </span>
              </p>
            </div>
          )}
        </div>

        {selectedWorkType !== CalculationType.WELD_COUNT && (
          <div>
            <Input
              label="Giá đơn vị (₫)"
              type="number"
              name="unitPrice"
              value={formData.unitPrice}
              onChange={handleChange}
              error={errors.unitPrice}
              step="0.01"
              min="0"
            />
          </div>
        )}

        <div className="md:col-span-2">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              name="isOvertime"
              checked={formData.isOvertime}
              onChange={handleChange}
              className="w-4 h-4 text-blue-600 dark:text-blue-400 border-gray-300 dark:border-gray-600 rounded focus:ring-blue-500 dark:focus:ring-blue-400"
            />
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Tăng ca</span>
          </label>
        </div>

        {formData.isOvertime && selectedWorkType === CalculationType.WELD_COUNT && (
          <div>
            <Input
              label="Số lượng hàng tăng ca"
              type="number"
              name="overtimeQuantity"
              value={formData.overtimeQuantity}
              onChange={handleChange}
              error={errors.overtimeQuantity}
              required
              step="1"
              min="1"
            />
            {selectedWorkItem && (
              <div className="mt-2 text-xs text-gray-600 dark:text-gray-400">
                {(() => {
                  const maxOvertimeQuantity =
                    selectedWorkItem.maxOvertimeQuantity ?? Math.floor((selectedWorkItem.totalQuantity || 0) / 4);
                  const remainingOvertime = Math.max(0, maxOvertimeQuantity - totalOvertimeQuantityMade);
                  return (
                    <>
                      <p>
                        <span className="font-medium">Đã tăng ca:</span> {totalOvertimeQuantityMade.toLocaleString('vi-VN')} SP /{' '}
                        <span className="font-medium">Cho phép:</span> {maxOvertimeQuantity.toLocaleString('vi-VN')} SP
                      </p>
                      <p className="mt-0.5">
                        <span className="font-medium">Tăng ca còn lại:</span>{' '}
                        <span className={remainingOvertime <= 0 ? 'text-red-600 font-semibold' : 'text-green-600 font-semibold'}>
                          {remainingOvertime.toLocaleString('vi-VN')} SP
                        </span>
                      </p>
                    </>
                  );
                })()}
              </div>
            )}
            {/* Calculate and display total amount for weld_count with overtime */}
            {selectedWorkItem && formData.quantity && parseFloat(formData.quantity) > 0 && formData.overtimeQuantity && parseFloat(formData.overtimeQuantity) > 0 && (
              <div className="mt-2 p-3 bg-green-50 border border-green-200 rounded-lg">
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-1">Tổng tiền dự kiến:</p>
                <p className="text-lg font-bold text-green-700">
                  {(() => {
                    const baseAmount = parseFloat(formData.quantity) * selectedWorkItem.weldsPerItem * selectedWorkItem.pricePerWeld;
                    let overtimeAmount = 0;
                    if (overtimeConfig && overtimeConfig.overtimePricePerWeld > 0) {
                      overtimeAmount = parseFloat(formData.overtimeQuantity) * selectedWorkItem.weldsPerItem * (selectedWorkItem.pricePerWeld + overtimeConfig.overtimePricePerWeld);
                    }
                    return (baseAmount + overtimeAmount).toLocaleString('vi-VN');
                  })()} ₫
                </p>
                <div className="text-xs text-gray-600 mt-1 space-y-0.5">
                  <p>
                    Tiền giờ thường: {formData.quantity} SP × {selectedWorkItem.weldsPerItem} mối/SP × {selectedWorkItem.pricePerWeld.toLocaleString('vi-VN')} ₫/mối = {(parseFloat(formData.quantity) * selectedWorkItem.weldsPerItem * selectedWorkItem.pricePerWeld).toLocaleString('vi-VN')} ₫
                  </p>
                  {overtimeConfig && overtimeConfig.overtimePricePerWeld > 0 && formData.overtimeQuantity && parseFloat(formData.overtimeQuantity) > 0 && (
                    <p>
                      Tiền tăng ca: {formData.overtimeQuantity} SP × {selectedWorkItem.weldsPerItem} mối/SP × {(selectedWorkItem.pricePerWeld + overtimeConfig.overtimePricePerWeld).toLocaleString('vi-VN')} ₫/mối = {(parseFloat(formData.overtimeQuantity) * selectedWorkItem.weldsPerItem * (selectedWorkItem.pricePerWeld + overtimeConfig.overtimePricePerWeld)).toLocaleString('vi-VN')} ₫
                    </p>
                  )}
                </div>
              </div>
            )}
            {/* Show base amount if no overtime quantity yet */}
            {selectedWorkItem && formData.quantity && parseFloat(formData.quantity) > 0 && (!formData.overtimeQuantity || parseFloat(formData.overtimeQuantity) <= 0) && (
              <div className="mt-2 p-3 bg-green-50 border border-green-200 rounded-lg">
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-1">Tổng tiền dự kiến:</p>
                <p className="text-lg font-bold text-green-700">
                  {(
                    parseFloat(formData.quantity) *
                    selectedWorkItem.weldsPerItem *
                    selectedWorkItem.pricePerWeld
                  ).toLocaleString('vi-VN')} ₫
                </p>
                <p className="text-xs text-gray-600 mt-1">
                  ({formData.quantity} SP × {selectedWorkItem.weldsPerItem} mối/SP × {selectedWorkItem.pricePerWeld.toLocaleString('vi-VN')} ₫/mối)
                </p>
              </div>
            )}
          </div>
        )}

        {formData.isOvertime && selectedWorkType === CalculationType.HOURLY && (
          <div>
            <Input
              label="Số giờ tăng ca"
              type="number"
              name="overtimeHours"
              value={formData.overtimeHours}
              onChange={handleChange}
              error={errors.overtimeHours}
              required
              step="0.5"
              min="0.5"
            />
            {/* Calculate and display total amount for hourly with overtime */}
            {formData.quantity && parseFloat(formData.quantity) > 0 && formData.unitPrice && parseFloat(formData.unitPrice) > 0 && formData.overtimeHours && parseFloat(formData.overtimeHours) > 0 && (
              <div className="mt-2 p-3 bg-green-50 border border-green-200 rounded-lg">
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-1">Tổng tiền dự kiến:</p>
                <p className="text-lg font-bold text-green-700">
                  {(() => {
                    const baseAmount = parseFloat(formData.quantity) * parseFloat(formData.unitPrice);
                    let overtimeAmount = 0;
                    if (overtimeConfig && overtimeConfig.overtimePercentage > 0) {
                      // Tiền tăng ca = số giờ tăng ca × (unitPrice + unitPrice × overtime_percentage/100)
                      // = số giờ tăng ca × unitPrice × (1 + overtime_percentage/100)
                      overtimeAmount = parseFloat(formData.overtimeHours) * parseFloat(formData.unitPrice) * (1 + overtimeConfig.overtimePercentage / 100);
                    }
                    return (baseAmount + overtimeAmount).toLocaleString('vi-VN');
                  })()} ₫
                </p>
                <div className="text-xs text-gray-600 mt-1 space-y-0.5">
                  <p>
                    Tiền giờ thường: {formData.quantity} giờ × {parseFloat(formData.unitPrice).toLocaleString('vi-VN')} ₫/giờ = {(parseFloat(formData.quantity) * parseFloat(formData.unitPrice)).toLocaleString('vi-VN')} ₫
                  </p>
                  {overtimeConfig && overtimeConfig.overtimePercentage > 0 && formData.overtimeHours && parseFloat(formData.overtimeHours) > 0 && (
                    <p>
                      Tiền tăng ca: {formData.overtimeHours} giờ × ({parseFloat(formData.unitPrice).toLocaleString('vi-VN')} ₫/giờ × {overtimeConfig.overtimePercentage}% + {parseFloat(formData.unitPrice).toLocaleString('vi-VN')}) = {(parseFloat(formData.overtimeHours) * parseFloat(formData.unitPrice) * (1 + overtimeConfig.overtimePercentage / 100)).toLocaleString('vi-VN')} ₫
                    </p>
                  )}
                </div>
              </div>
            )}
            {/* Show base amount if no overtime hours yet */}
            {formData.quantity && parseFloat(formData.quantity) > 0 && formData.unitPrice && parseFloat(formData.unitPrice) > 0 && (!formData.overtimeHours || parseFloat(formData.overtimeHours) <= 0) && (
              <div className="mt-2 p-3 bg-green-50 border border-green-200 rounded-lg">
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-1">Tổng tiền dự kiến:</p>
                <p className="text-lg font-bold text-green-700">
                  {(parseFloat(formData.quantity) * parseFloat(formData.unitPrice)).toLocaleString('vi-VN')} ₫
                </p>
                <p className="text-xs text-gray-600 mt-1">
                  ({formData.quantity} giờ × {parseFloat(formData.unitPrice).toLocaleString('vi-VN')} ₫/giờ)
                </p>
              </div>
            )}
          </div>
        )}

        {/* Show total amount for weld_count without overtime */}
        {!formData.isOvertime && selectedWorkType === CalculationType.WELD_COUNT && selectedWorkItem && formData.quantity && parseFloat(formData.quantity) > 0 && (
          <div className="md:col-span-2">
            <div className="mt-2 p-3 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-sm font-medium text-gray-900 mb-1">Tổng tiền dự kiến:</p>
              <p className="text-lg font-bold text-green-700">
                {(
                  parseFloat(formData.quantity) *
                  selectedWorkItem.weldsPerItem *
                  selectedWorkItem.pricePerWeld
                ).toLocaleString('vi-VN')} ₫
              </p>
              <p className="text-xs text-gray-600 mt-1">
                ({formData.quantity} SP × {selectedWorkItem.weldsPerItem} mối/SP × {selectedWorkItem.pricePerWeld.toLocaleString('vi-VN')} ₫/mối)
              </p>
            </div>
          </div>
        )}

        {/* Show total amount for hourly without overtime */}
        {!formData.isOvertime && selectedWorkType === CalculationType.HOURLY && formData.quantity && parseFloat(formData.quantity) > 0 && formData.unitPrice && parseFloat(formData.unitPrice) > 0 && (
          <div className="md:col-span-2">
            <div className="mt-2 p-3 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-sm font-medium text-gray-900 mb-1">Tổng tiền dự kiến:</p>
              <p className="text-lg font-bold text-green-700">
                {(parseFloat(formData.quantity) * parseFloat(formData.unitPrice)).toLocaleString('vi-VN')} ₫
              </p>
              <p className="text-xs text-gray-600 mt-1">
                ({formData.quantity} giờ × {parseFloat(formData.unitPrice).toLocaleString('vi-VN')} ₫/giờ)
              </p>
            </div>
          </div>
        )}

        {isEditMode && workRecord?.status && (
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              Trạng thái
            </label>
            <div className="px-3 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-200">
              <span
                className={`inline-flex px-2.5 py-1 rounded-full text-xs font-medium ${
                  workRecord.status === 'Tạo mới'
                    ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300'
                }`}
              >
                {workRecord.status}
              </span>
            </div>
          </div>
        )}

        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
            Ghi chú
          </label>
          <textarea
            name="notes"
            value={formData.notes}
            onChange={handleChange}
            rows={3}
            className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent transition-all"
          />
        </div>
      </div>

      <div className="flex flex-col sm:flex-row justify-end gap-2 sm:gap-2 pt-4">
        <Button type="button" variant="outline" onClick={onCancel} className="w-full sm:w-auto">
          Hủy
        </Button>
        <Button 
          type="submit" 
          isLoading={isSubmitting}
          disabled={hasCriticalErrors || isSubmitting}
          title={hasCriticalErrors ? 'Vui lòng sửa các lỗi validation trước khi tạo mới' : ''}
          className="w-full sm:w-auto"
        >
          {isEditMode ? 'Cập nhật' : 'Tạo mới'}
        </Button>
      </div>
    </form>

    {/* Quantity Exceeded Modal */}
    <Transition appear show={showQuantityExceedModal} as={Fragment}>
      <Dialog as="div" className="relative z-10" onClose={() => setShowQuantityExceedModal(false)}>
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-200"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black bg-opacity-25" />
        </Transition.Child>

        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4 text-center">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-300"
              enterFrom="opacity-0 scale-95"
              enterTo="opacity-100 scale-100"
              leave="ease-in duration-200"
              leaveFrom="opacity-100 scale-100"
              leaveTo="opacity-0 scale-95"
            >
              <Dialog.Panel className="w-full max-w-md transform overflow-hidden rounded-2xl bg-white p-4 sm:p-6 text-left align-middle shadow-xl transition-all mx-4">
                <div className="flex items-start gap-3 sm:gap-4">
                  <div className="flex-shrink-0">
                    <ExclamationTriangleIcon className="h-10 w-10 sm:h-12 sm:w-12 text-red-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <Dialog.Title as="h3" className="text-base sm:text-lg font-medium leading-6 text-gray-900">
                      {(errors.quantity && errors.quantity.includes('vượt quá số giờ còn lại')) || (errors.overtimeHours && errors.overtimeHours.includes('vượt quá 24 giờ'))
                        ? 'Cảnh báo số giờ vượt quá' 
                        : 'Cảnh báo số lượng vượt quá'}
                    </Dialog.Title>
                    <div className="mt-2">
                      <p className="text-sm text-gray-500">
                        {errors.quantity && errors.quantity.includes('vượt quá số lượng còn lại') ? (
                          <>
                            Số lượng sản phẩm làm được vượt quá số lượng cần làm. Vui lòng điều chỉnh số lượng hoặc số lượng tăng ca cho phù hợp.
                            <br />
                            <span className="mt-2 inline-block text-xs text-gray-600 dark:text-gray-400 font-medium">
                              {errors.quantity}
                            </span>
                          </>
                        ) : errors.quantity && errors.quantity.includes('vượt quá số giờ còn lại') ? (
                          <>
                            Số giờ làm việc vượt quá số giờ còn lại trong ngày. Vui lòng điều chỉnh số giờ hoặc số giờ tăng ca cho phù hợp.
                            <br />
                            <span className="mt-2 inline-block text-xs text-gray-600 dark:text-gray-400 font-medium">
                              {errors.quantity}
                            </span>
                          </>
                        ) : errors.overtimeQuantity && errors.overtimeQuantity.includes('vượt quá số lượng được tăng ca') ? (
                          <>
                            Số lượng tăng ca vượt quá số lượng được tăng ca còn lại của sản phẩm. Vui lòng điều chỉnh số lượng tăng ca cho phù hợp.
                            <br />
                            <span className="mt-2 inline-block text-xs text-gray-600 dark:text-gray-400 font-medium">
                              {errors.overtimeQuantity}
                            </span>
                          </>
                        ) : errors.overtimeQuantity && errors.overtimeQuantity.includes('vượt quá số lượng cần làm') ? (
                          <>
                            Tổng số lượng sản phẩm (bao gồm tăng ca) vượt quá số lượng cần làm. Vui lòng điều chỉnh số lượng tăng ca cho phù hợp.
                            <br />
                            <span className="mt-2 inline-block text-xs text-gray-600 dark:text-gray-400 font-medium">
                              {errors.overtimeQuantity}
                            </span>
                          </>
                        ) : errors.overtimeHours && errors.overtimeHours.includes('vượt quá 24 giờ') ? (
                          <>
                            Tổng số giờ làm việc (bao gồm tăng ca) vượt quá 24 giờ/ngày. Vui lòng điều chỉnh số giờ tăng ca cho phù hợp.
                            <br />
                            <span className="mt-2 inline-block text-xs text-gray-600 dark:text-gray-400 font-medium">
                              {errors.overtimeHours}
                            </span>
                          </>
                        ) : (
                          'Số lượng hoặc số giờ vượt quá giới hạn. Vui lòng điều chỉnh lại.'
                        )}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 sm:mt-6 flex flex-col sm:flex-row justify-end gap-2">
                  <Button variant="outline" onClick={() => setShowQuantityExceedModal(false)} className="w-full sm:w-auto">
                    Hủy bỏ
                  </Button>
                </div>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
    </>
  );
};

