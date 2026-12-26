import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDownIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { useAppSelector } from '../../store/hooks';
import { UserRole } from '../../types/auth.types';
import { AppIcon, type AppIconName } from '../icons/AppIcon';

interface MenuItem {
  name: string;
  path: string;
  icon: AppIconName;
  soft: string;
}

interface MenuGroup {
  id: string;
  name: string;
  icon: AppIconName;
  soft: string;
  items: MenuItem[];
}

const sharedItems: MenuItem[] = [
  { name: 'Bảng điều khiển', path: '/dashboard', icon: 'dashboard', soft: 'bg-sky-50 dark:bg-sky-950/40' },
  { name: 'Nhân viên', path: '/employees', icon: 'employees', soft: 'bg-amber-50 dark:bg-amber-950/40' },
  { name: 'Cấu hình tăng ca', path: '/work/overtime-configs', icon: 'overtime', soft: 'bg-indigo-50 dark:bg-indigo-950/40' },
];

const workshopGroups: MenuGroup[] = [
  {
    id: 'steel',
    name: 'Xưởng sắt',
    icon: 'workshop',
    soft: 'bg-slate-100 dark:bg-slate-800',
    items: [
      { name: 'Loại công việc', path: '/work/types', icon: 'workTypes', soft: 'bg-orange-50 dark:bg-orange-950/40' },
      { name: 'Sản phẩm', path: '/work/items', icon: 'products', soft: 'bg-sky-50 dark:bg-sky-950/40' },
      { name: 'Khách', path: '/work/customers', icon: 'customer', soft: 'bg-blue-50 dark:bg-blue-950/40' },
      { name: 'Xuất hàng', path: '/work/shipments', icon: 'shipment', soft: 'bg-cyan-50 dark:bg-cyan-950/40' },
      { name: 'Nguyên liệu', path: '/materials', icon: 'materials', soft: 'bg-slate-100 dark:bg-slate-800' },
      { name: 'Bản ghi công việc', path: '/work/records', icon: 'records', soft: 'bg-emerald-50 dark:bg-emerald-950/40' },
      { name: 'Lương tháng', path: '/work/salaries', icon: 'salary', soft: 'bg-green-50 dark:bg-green-950/40' },
      { name: 'Báo cáo', path: '/work/reports', icon: 'reports', soft: 'bg-blue-50 dark:bg-blue-950/40' },
      { name: 'Top nhân viên', path: '/work/top-performers', icon: 'trophy', soft: 'bg-amber-50 dark:bg-amber-950/40' },
      { name: 'Nhìn lại năm', path: '/work/year-summary', icon: 'calendar', soft: 'bg-violet-50 dark:bg-violet-950/40' },
    ],
  },
  {
    id: 'thu-cong',
    name: 'Xưởng thủ công',
    icon: 'craftWorkshop',
    soft: 'bg-amber-50 dark:bg-amber-950/40',
    items: [
      { name: 'Báo giá', path: '/thu-cong/quotes', icon: 'quote', soft: 'bg-sky-50 dark:bg-sky-950/40' },
      { name: 'Đại lý', path: '/thu-cong/dealers', icon: 'dealer', soft: 'bg-teal-50 dark:bg-teal-950/40' },
    ],
  },
];

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  isCollapsed: boolean;
}

const pathMatches = (pathname: string, path: string) =>
  pathname === path || (path === '/work/items' && pathname.startsWith('/work/items/')) || pathname.startsWith(`${path}/`);

export const Sidebar = ({ isOpen, onClose, isCollapsed }: SidebarProps) => {
  const location = useLocation();
  const { user } = useAppSelector((state) => state.auth);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({ steel: true, 'thu-cong': true });

  const isActive = (path: string) => pathMatches(location.pathname, path);

  useEffect(() => {
    const activeGroup = workshopGroups.find((group) => group.items.some((item) => isActive(item.path)));
    if (!activeGroup) return;
    setOpenGroups((current) => (current[activeGroup.id] ? current : { ...current, [activeGroup.id]: true }));
  }, [location.pathname]);

  const handleLinkClick = () => {
    if (window.innerWidth < 1024) {
      onClose();
    }
  };

  const renderItem = (item: MenuItem, nested = false) => {
    const active = isActive(item.path);
    return (
      <Link
        key={item.path}
        to={item.path}
        onClick={handleLinkClick}
        className={`
          flex items-center gap-3 rounded-2xl text-sm font-medium transition-all duration-150
          ${isCollapsed ? 'justify-center px-2 py-2.5' : nested ? 'px-3 py-2' : 'px-3 py-2.5'}
          ${
            active
              ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
              : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100'
          }
        `}
        title={isCollapsed ? item.name : undefined}
      >
        <span className={`inline-flex ${nested && !isCollapsed ? 'h-8 w-8' : 'h-9 w-9'} flex-shrink-0 items-center justify-center rounded-xl ${active ? 'bg-white shadow-sm dark:bg-slate-900' : item.soft}`}>
          <AppIcon name={item.icon} className={nested && !isCollapsed ? 'h-6 w-6' : 'h-7 w-7'} />
        </span>
        {!isCollapsed && (
          <span className={`whitespace-nowrap ${active ? 'font-semibold' : 'font-medium'}`}>
            {item.name}
          </span>
        )}
      </Link>
    );
  };

  if (user?.role === UserRole.EMPLOYEE || user?.role === UserRole.DISPATCHER) {
    return null;
  }

  return (
    <>
      <div
        className={`
          fixed left-0 top-0 h-screen bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 z-50 overflow-y-auto
          transform transition-all duration-300 ease-in-out
          lg:translate-x-0 lg:z-30
          ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
          ${isCollapsed ? 'w-20' : 'w-64'}
        `}
      >
        <div className="flex items-center justify-between gap-2.5 px-4 lg:px-6 h-14 border-b border-gray-200 dark:border-gray-700">
          <div className={`flex items-center gap-2.5 ${isCollapsed ? 'justify-center w-full' : ''}`}>
            <AppIcon name="brand" className="h-9 w-9 flex-shrink-0" />
            {!isCollapsed && (
              <span className="text-lg font-semibold text-gray-900 dark:text-gray-100 whitespace-nowrap">Mỹ nghệ việt</span>
            )}
          </div>
          <button
            onClick={onClose}
            className="lg:hidden p-1 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            aria-label="Close menu"
          >
            <XMarkIcon className="w-6 h-6 text-gray-600 dark:text-gray-300" />
          </button>
        </div>

        <nav className={`py-4 ${isCollapsed ? 'px-2' : 'px-3'}`}>
          {!isCollapsed && (
            <p className="px-3 text-[10px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-3">
              Toàn công ty
            </p>
          )}
          <div className="space-y-0.5">
            {sharedItems.map((item) => renderItem(item))}
          </div>

          <div className="mt-4 space-y-2">
            {workshopGroups.map((group) => {
              const groupActive = group.items.some((item) => isActive(item.path));
              const expanded = isCollapsed || openGroups[group.id];
              return (
                <div key={group.id}>
                  {isCollapsed ? (
                    <div className="mb-1 flex justify-center" title={group.name}>
                      <span className={`inline-flex h-9 w-9 items-center justify-center rounded-xl ${groupActive ? 'bg-blue-50 dark:bg-blue-900/30' : group.soft}`}>
                        <AppIcon name={group.icon} className="h-7 w-7" />
                      </span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setOpenGroups((current) => ({ ...current, [group.id]: !current[group.id] }))}
                      className={`flex min-h-11 w-full items-center gap-3 rounded-2xl px-3 py-2 text-left text-sm font-semibold ${
                        groupActive
                          ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100'
                          : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800'
                      }`}
                      aria-expanded={expanded}
                    >
                      <span className={`inline-flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl ${group.soft}`}>
                        <AppIcon name={group.icon} className="h-7 w-7" />
                      </span>
                      <span className="min-w-0 flex-1 truncate">{group.name}</span>
                      <ChevronDownIcon className={`h-4 w-4 flex-shrink-0 text-slate-400 transition ${expanded ? 'rotate-180' : ''}`} />
                    </button>
                  )}
                  {expanded && (
                    <div className={`space-y-0.5 ${isCollapsed ? '' : 'mt-1 pl-5'}`}>
                      {group.items.map((item) => renderItem(item, true))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </nav>
      </div>
    </>
  );
};
