import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { fetchEmployees, setPagination, setFilters, createEmployee, updateEmployee, clearCurrentEmployee } from '../store/slices/employeeSlice';
import { Layout } from '../components/layout/Layout';
import { PageHero, heroPrimaryAction, pageSurfaceClass } from '../components/layout/PageHero';
import { AppIcon } from '../components/icons/AppIcon';
import { EmployeeList } from '../components/employees/EmployeeList';
import { Pagination } from '../components/employees/Pagination';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { LoadingOverlay } from '../components/common/LoadingOverlay';
import { EmployeeModal } from '../components/employees/EmployeeModal';
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { PlusIcon } from '@heroicons/react/24/solid';
import type { CreateEmployeeDto, UpdateEmployeeDto, EmployeeResponse } from '../types/employee.types';
import { mediaService } from '../services/media.service';
import { prepareProductPhoto } from '../components/work/ProductPhotoPicker';

export const EmployeeListPage = () => {
  const dispatch = useAppDispatch();
  const [searchParams] = useSearchParams();
  const { employees, filters, pagination, error, isLoadingFetch, isLoadingDelete } = useAppSelector(
    (state) => state.employees
  );
  const { user } = useAppSelector((state) => state.auth);
  const { sort } = useAppSelector((state) => state.employees);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeResponse | null>(null);
  const [searchValue, setSearchValue] = useState(filters.name || '');

  // Check for department filter from URL and update filters
  useEffect(() => {
    const department = searchParams.get('department');
    if (department && department !== filters.department) {
      const newFilters = { department };
      dispatch(setFilters(newFilters));
      dispatch(setPagination({ ...pagination, page: 1 }));
      dispatch(fetchEmployees({ filters: newFilters, pagination: { ...pagination, page: 1 }, sort }));
    } else if (!department && filters.department) {
      // Clear department filter if not in URL
      const newFilters = { ...filters };
      delete newFilters.department;
      dispatch(setFilters(newFilters));
      dispatch(setPagination({ ...pagination, page: 1 }));
      dispatch(fetchEmployees({ filters: newFilters, pagination: { ...pagination, page: 1 }, sort }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // Initial fetch on mount
  useEffect(() => {
    console.log('EmployeeListPage mounted, fetching employees...');
    console.log('Current user:', user);
    const department = searchParams.get('department');
    const initialFilters = department ? { department } : filters;
    dispatch(fetchEmployees({ filters: initialFilters, pagination, sort }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch]);

  // Fetch employees when page, pageSize, or filters change
  useEffect(() => {
    const department = searchParams.get('department');
    const currentFilters = department ? { department } : filters;
    dispatch(fetchEmployees({ filters: currentFilters, pagination, sort }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch, pagination.page, pagination.pageSize, filters.department]);

  const handlePageChange = (page: number) => {
    dispatch(setPagination({ ...pagination, page }));
  };

  const handleCreate = () => {
    setSelectedEmployee(null);
    setIsModalOpen(true);
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setSelectedEmployee(null);
    dispatch(clearCurrentEmployee());
  };

  const handleModalSubmit = async (data: CreateEmployeeDto | UpdateEmployeeDto, photo?: File | null) => {
    try {
      let employeeId = selectedEmployee?.id;
      if (selectedEmployee) {
        await dispatch(updateEmployee({ id: selectedEmployee.id, employeeData: data as UpdateEmployeeDto })).unwrap();
      } else {
        const created = await dispatch(createEmployee(data as CreateEmployeeDto)).unwrap();
        employeeId = created.id;
      }
      if (photo && employeeId) {
        try {
          const prepared = await prepareProductPhoto(photo);
          await mediaService.uploadEmployeeAvatar(employeeId, prepared);
        } catch (photoError: any) {
          alert(photoError?.response?.data?.message || photoError?.message || 'Đã lưu nhân viên nhưng chưa lưu được ảnh');
        }
      }
      setIsModalOpen(false);
      setSelectedEmployee(null);
      dispatch(clearCurrentEmployee());
      // Refresh the list
      dispatch(fetchEmployees({ filters, pagination, sort }));
    } catch (error) {
      // Error is handled by Redux slice
    }
  };

  // Sync search value with filters
  useEffect(() => {
    setSearchValue(filters.name || '');
  }, [filters.name]);

  // Debounced search effect
  useEffect(() => {
    const timer = setTimeout(() => {
      const newNameFilter = searchValue.trim() || undefined;
      const currentNameFilter = filters.name || undefined;
      
      // Only update if filters actually changed
      if (newNameFilter !== currentNameFilter) {
        const newFilters = { ...filters };
        if (newNameFilter) {
          newFilters.name = newNameFilter;
        } else {
          delete newFilters.name;
        }
        dispatch(setFilters(newFilters));
        dispatch(setPagination({ ...pagination, page: 1 }));
        dispatch(fetchEmployees({ filters: newFilters, pagination: { ...pagination, page: 1 }, sort }));
      }
    }, 300); // 300ms delay

    return () => clearTimeout(timer);
  }, [searchValue]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchValue(e.target.value);
  };

  if (isLoadingFetch && employees.length === 0) {
    return (
      <Layout>
        <div className="flex justify-center items-center min-h-screen">
          <div className="text-gray-500 dark:text-gray-400">Đang tải nhân viên...</div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="pt-2 lg:pt-6">
        <PageHero
          crumbs={
            filters.department
              ? [
                  { label: 'Trang chủ', to: '/dashboard' },
                  { label: 'Nhân viên', to: '/employees' },
                  { label: filters.department },
                ]
              : [{ label: 'Trang chủ', to: '/dashboard' }, { label: 'Nhân viên' }]
          }
          eyebrow="Nhân sự"
          title={filters.department || 'Nhân viên'}
          description="Hồ sơ, ảnh đại diện và phòng ban của từng người."
          icon={<AppIcon name="employees" className="h-10 w-10" />}
          actions={
            <button type="button" onClick={handleCreate} className={heroPrimaryAction}>
              <PlusIcon className="h-5 w-5" />
              Thêm nhân viên
            </button>
          }
        />

        <div className={`mb-4 p-3 sm:p-4 ${pageSurfaceClass}`}>
          <div className="relative w-full max-w-md">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm kiếm..."
              value={searchValue}
              onChange={handleSearchChange}
              className="min-h-11 w-full rounded-2xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-base text-slate-800 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 sm:text-sm"
            />
          </div>
        </div>

        {error && <ErrorMessage message={error} className="mb-4" />}

        {/* Table Card */}
        <LoadingOverlay isLoading={isLoadingFetch}>
          <div className={`${pageSurfaceClass} overflow-hidden`}>
            <EmployeeList hideControls={true} />

            {/* Pagination Footer */}
            {pagination.total > 0 && (
              <div className="px-4 lg:px-6 py-4 border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 rounded-b-lg">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">
                    Hiển thị <span className="font-medium">{((pagination.page - 1) * pagination.pageSize) + 1}</span> đến{' '}
                    <span className="font-medium">{Math.min(pagination.page * pagination.pageSize, pagination.total)}</span> trong tổng số{' '}
                    <span className="font-medium">{pagination.total}</span> bản ghi
                  </p>
                  {pagination.totalPages > 1 && (
                    <Pagination
                      currentPage={pagination.page}
                      totalPages={pagination.totalPages}
                      hasNextPage={pagination.hasNextPage}
                      hasPreviousPage={pagination.hasPreviousPage}
                      onPageChange={handlePageChange}
                    />
                  )}
                </div>
              </div>
            )}
          </div>
        </LoadingOverlay>

        {/* Employee Modal */}
        <EmployeeModal
          isOpen={isModalOpen}
          employee={selectedEmployee}
          onClose={handleModalClose}
          onSubmit={handleModalSubmit}
          isLoading={isLoadingFetch || isLoadingDelete}
        />
      </div>
    </Layout>
  );
};

