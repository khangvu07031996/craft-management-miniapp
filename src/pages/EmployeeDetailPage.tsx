import { useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { fetchEmployeeById, clearCurrentEmployee } from '../store/slices/employeeSlice';
import { Layout } from '../components/layout/Layout';
import { PageHero } from '../components/layout/PageHero';
import { AppIcon } from '../components/icons/AppIcon';
import { EmployeeProfileSection } from '../components/employees/EmployeeProfileSection';
import { EmployeePersonalInfoSection } from '../components/employees/EmployeePersonalInfoSection';
import { EmployeeAddressSection } from '../components/employees/EmployeeAddressSection';
import { EmployeeSalarySection } from '../components/employees/EmployeeSalarySection';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { isSteelWorkshopDepartment } from '../utils/yearSummary';

export const EmployeeDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { currentEmployee, isLoading, error } = useAppSelector((state) => state.employees);

  useEffect(() => {
    if (id) {
      dispatch(fetchEmployeeById(id));
    }
    // Cleanup when component unmounts
    return () => {
      dispatch(clearCurrentEmployee());
    };
  }, [id, dispatch]);

  if (isLoading) {
    return (
      <Layout>
        <div className="flex justify-center items-center min-h-screen">
          <div className="text-gray-500 dark:text-gray-400">Đang tải thông tin nhân viên...</div>
        </div>
      </Layout>
    );
  }

  if (error || !currentEmployee) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center min-h-screen">
          <ErrorMessage message={error || 'Không tìm thấy nhân viên'} />
          <button
            onClick={() => navigate('/employees')}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Quay lại danh sách nhân viên
          </button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="pt-2 lg:pt-6">
        <PageHero
          crumbs={[
            { label: 'Trang chủ', to: '/dashboard' },
            { label: 'Nhân viên', to: '/employees' },
            { label: 'Hồ sơ' },
          ]}
          eyebrow="Nhân sự"
          title={`${currentEmployee.firstName} ${currentEmployee.lastName}`.trim() || 'Hồ sơ'}
          description={currentEmployee.department || 'Thông tin cá nhân, lương và địa chỉ.'}
          icon={<AppIcon name="employees" className="h-10 w-10" />}
        />

        {/* Profile Section */}
        <div className="mb-6">
          <EmployeeProfileSection employee={currentEmployee} />
        </div>

        {/* Personal Information Section */}
        <div className="mb-6">
          <EmployeePersonalInfoSection employee={currentEmployee} />
        </div>

        {/* Salary Section */}
        <div className="mb-6">
          <EmployeeSalarySection employee={currentEmployee} />
        </div>

        {isSteelWorkshopDepartment(currentEmployee.department) && (
          <div className="mb-6">
            <Link
              to={`/work/year-summary?employeeId=${currentEmployee.id}&year=${new Date().getFullYear()}`}
              className="inline-flex min-h-11 items-center rounded-2xl bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Mở hành trình năm
            </Link>
          </div>
        )}

        {/* Address Section */}
        <div className="mb-6">
          <EmployeeAddressSection employee={currentEmployee} />
        </div>
      </div>
    </Layout>
  );
};

