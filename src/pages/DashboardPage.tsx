import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { fetchDepartmentStats } from '../store/slices/employeeSlice';
import { Layout } from '../components/layout/Layout';
import { PageHero } from '../components/layout/PageHero';
import { AppIcon } from '../components/icons/AppIcon';
import { DepartmentCard } from '../components/dashboard/DepartmentCard';
import { ErrorMessage } from '../components/common/ErrorMessage';

export const DashboardPage = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { departmentStats, isLoading, error } = useAppSelector((state) => state.employees);

  useEffect(() => {
    dispatch(fetchDepartmentStats());
  }, [dispatch]);

  const handleCardClick = (department: string) => {
    navigate(`/employees?department=${encodeURIComponent(department)}`);
  };

  return (
    <Layout>
      <div className="pt-2 lg:pt-6">
        <PageHero
          crumbs={[{ label: 'Trang chủ', to: '/dashboard' }, { label: 'Bảng điều khiển' }]}
          eyebrow="Tổng quan"
          title="Bảng điều khiển"
          description="Xem số nhân viên theo từng phòng ban. Bấm vào thẻ để mở danh sách."
          icon={<AppIcon name="dashboard" className="h-10 w-10" />}
        />

        {error && <ErrorMessage message={error} className="mb-4" />}

        {/* Department Cards */}
        {isLoading ? (
          <div className="flex justify-center items-center h-64">
            <div className="text-gray-500 dark:text-gray-400">Đang tải dữ liệu...</div>
          </div>
        ) : departmentStats.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500 dark:text-gray-400">Không có dữ liệu phòng ban</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {departmentStats.map((stat) => (
              <DepartmentCard
                key={stat.department}
                department={stat.department}
                count={stat.count}
                onClick={() => handleCardClick(stat.department)}
              />
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
};

