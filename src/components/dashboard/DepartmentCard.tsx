import { AppIcon, type AppIconName } from '../icons/AppIcon';

interface DepartmentCardProps {
  department: string;
  count: number;
  onClick: () => void;
}

const getDepartmentLook = (department: string): { icon: AppIconName; soft: string } => {
  const deptLower = department.toLowerCase();

  if (deptLower.includes('qa')) {
    return { icon: 'qa', soft: 'bg-teal-50 dark:bg-teal-950/40' };
  }
  if (deptLower.includes('bèo') || deptLower.includes('nhựa') || deptLower.includes('sơn')) {
    return { icon: 'paint', soft: 'bg-orange-50 dark:bg-orange-950/40' };
  }
  if (deptLower.includes('văn phòng') || deptLower.includes('office')) {
    return { icon: 'office', soft: 'bg-sky-50 dark:bg-sky-950/40' };
  }
  if (deptLower.includes('xưởng') || deptLower.includes('sắt') || deptLower.includes('sản xuất')) {
    return { icon: 'workshop', soft: 'bg-slate-100 dark:bg-slate-800' };
  }
  return { icon: 'office', soft: 'bg-sky-50 dark:bg-sky-950/40' };
};

export const DepartmentCard = ({ department, count, onClick }: DepartmentCardProps) => {
  const look = getDepartmentLook(department);

  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full rounded-3xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:border-slate-300 hover:shadow-md dark:border-slate-700 dark:bg-slate-800"
    >
      <div className="flex items-center justify-between gap-3">
        <span className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl ${look.soft}`}>
          <AppIcon name={look.icon} className="h-8 w-8" />
        </span>
        <span className="text-xs font-medium text-slate-400">Nhân sự</span>
      </div>
      <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-slate-100">{department}</h3>
      <p className="mt-1 text-2xl font-bold text-slate-800 dark:text-slate-100">{count}</p>
      <p className="text-sm text-slate-500 dark:text-slate-400">nhân viên</p>
    </button>
  );
};

