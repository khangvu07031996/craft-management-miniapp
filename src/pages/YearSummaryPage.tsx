import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Layout } from '../components/layout/Layout';
import { PageHero, heroPrimaryAction, heroSecondaryAction, pageSurfaceClass } from '../components/layout/PageHero';
import { AppIcon } from '../components/icons/AppIcon';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { workReportService } from '../services/work.service';
import { formatDate } from '../utils/date';
import { formatEmployeeDisplayName } from '../utils/employeeDisplayName';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { fetchEmployees } from '../store/slices/employeeSlice';
import { UserRole } from '../types/auth.types';
import type { YearSummaryEmployeeRow, YearSummaryReport } from '../types/work.types';

const formatCurrency = (amount: number): string =>
  new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount);

function formatQty(value: number): string {
  if (Number.isInteger(value)) return String(value);
  return value.toFixed(1);
}

function csvCell(value: string | number): string {
  return `"${String(value).replace(/"/g, '""')}"`;
}

export const YearSummaryPage = () => {
  const dispatch = useAppDispatch();
  const { user } = useAppSelector((state) => state.auth);
  const { employees } = useAppSelector((state) => state.employees);
  const isEmployee = user?.role === UserRole.EMPLOYEE;
  const [searchParams, setSearchParams] = useSearchParams();

  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(() => {
    const fromQuery = parseInt(searchParams.get('year') || '', 10);
    return Number.isInteger(fromQuery) ? fromQuery : currentYear;
  });
  const [fullYear, setFullYear] = useState(searchParams.get('fullYear') === '1');
  const [department, setDepartment] = useState(searchParams.get('department') || '');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(
    isEmployee ? user?.employeeId || '' : searchParams.get('employeeId') || ''
  );

  const [report, setReport] = useState<YearSummaryReport | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadReport = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await workReportService.getYearSummaryReport({
        year,
        fullYear,
        department: isEmployee ? undefined : department || undefined,
        employeeId: isEmployee ? user?.employeeId : undefined,
      });
      setReport(data);
    } catch (err: unknown) {
      const msg =
        err && typeof err === 'object' && 'response' in err
          ? (err as { response?: { data?: { message?: string } } }).response?.data?.message
          : undefined;
      setError(msg || (err instanceof Error ? err.message : 'Không thể chạy tổng kết năm'));
      setReport(null);
    } finally {
      setIsLoading(false);
    }
  }, [year, fullYear, department, isEmployee, user?.employeeId]);

  useEffect(() => {
    if (!isEmployee) {
      dispatch(fetchEmployees({ filters: {}, pagination: { page: 1, pageSize: 1000 }, sort: {} }));
    }
  }, [dispatch, isEmployee]);

  useEffect(() => {
    void loadReport();
  }, [loadReport]);

  useEffect(() => {
    const next = new URLSearchParams();
    next.set('year', String(year));
    if (fullYear) next.set('fullYear', '1');
    if (!isEmployee && department) next.set('department', department);
    if (!isEmployee && selectedEmployeeId) next.set('employeeId', selectedEmployeeId);
    setSearchParams(next, { replace: true });
  }, [year, fullYear, department, selectedEmployeeId, isEmployee, setSearchParams]);

  const departments = useMemo(() => {
    return [...new Set(employees.map((row) => row.department).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi'));
  }, [employees]);

  const employeeOptions = useMemo(() => {
    const source = report?.employees.length
      ? report.employees
      : employees
          .filter((row) => !department || row.department === department)
          .map((row) => ({
            employeeId: row.id,
            firstName: row.firstName,
            lastName: row.lastName,
            employeeCode: row.employeeId,
          }));
    return source;
  }, [report, employees, department]);

  const selectedEmployee = useMemo(() => {
    if (!report) return null;
    if (isEmployee) return report.employees[0] || null;
    if (!selectedEmployeeId) return null;
    return report.employees.find((row) => row.employeeId === selectedEmployeeId) || null;
  }, [report, selectedEmployeeId, isEmployee]);

  const exportCsv = () => {
    if (!report) return;
    const lines = ['\ufeff'];
    lines.push(`Tổng kết năm nhân viên — ${report.periodLabel}`);
    lines.push(`Từ ${formatDate(report.dateFrom)} đến ${formatDate(report.dateTo)}`);
    lines.push(
      'Nhân viên,Mã NV,Phòng ban,Ngày làm,Số lượng,Tiền công,Giờ TC,Lượng TC,Đã TT,Chưa TT,Phiếu đã TT,Phiếu tạm tính'
    );
    for (const row of report.employees) {
      lines.push(
        [
          csvCell(formatEmployeeDisplayName(row)),
          csvCell(row.employeeCode),
          csvCell(row.department || ''),
          row.workDays,
          row.totalQuantity,
          row.workAmount,
          row.overtimeHours,
          row.overtimeQuantity,
          row.paidNet,
          row.unpaidNet,
          row.paidSlipCount,
          row.unpaidSlipCount,
        ].join(',')
      );
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `tong-ket-nam-${report.year}-${report.dateFrom}-${report.dateTo}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const printSummary = () => {
    window.print();
  };

  return (
    <Layout>
      <div className="pt-2 lg:pt-6 year-summary-page">
        <PageHero
          crumbs={[
            { label: 'Trang chủ', to: isEmployee ? '/work/records' : '/dashboard' },
            { label: 'Tổng kết năm' },
          ]}
          eyebrow="Nhân sự"
          title="Tổng kết năm chạy"
          description="Tổng hợp công, tăng ca và lương của từng nhân viên trong năm. Năm hiện tại mặc định tính đến hôm nay."
          icon={<AppIcon name="calendar" className="h-10 w-10" />}
          actions={
            <>
              <button type="button" onClick={() => void loadReport()} className={heroPrimaryAction}>
                Chạy lại
              </button>
              <button type="button" onClick={exportCsv} className={heroSecondaryAction} disabled={!report}>
                Xuất CSV
              </button>
              <button type="button" onClick={printSummary} className={heroSecondaryAction} disabled={!report}>
                In
              </button>
            </>
          }
        />

        <div className={`mb-5 p-4 lg:p-5 print:hidden ${pageSurfaceClass}`}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block">
              <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-gray-600 dark:text-gray-400">
                Năm
              </span>
              <input
                type="number"
                value={year}
                onChange={(event) => setYear(parseInt(event.target.value, 10) || currentYear)}
                className="w-full rounded-lg border border-gray-300/80 bg-white px-4 py-2.5 text-sm text-gray-700 shadow-sm dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-gray-600 dark:text-gray-400">
                Phạm vi
              </span>
              <select
                value={fullYear ? 'full' : 'running'}
                onChange={(event) => setFullYear(event.target.value === 'full')}
                className="w-full rounded-lg border border-gray-300/80 bg-white px-4 py-2.5 text-sm text-gray-700 shadow-sm dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200"
              >
                <option value="running">Năm chạy đến hôm nay</option>
                <option value="full">Cả năm</option>
              </select>
            </label>

            {!isEmployee && (
              <label className="block">
                <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-gray-600 dark:text-gray-400">
                  Phòng ban
                </span>
                <select
                  value={department}
                  onChange={(event) => {
                    setDepartment(event.target.value);
                    setSelectedEmployeeId('');
                  }}
                  className="w-full rounded-lg border border-gray-300/80 bg-white px-4 py-2.5 text-sm text-gray-700 shadow-sm dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200"
                >
                  <option value="">Tất cả phòng ban</option>
                  {departments.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {!isEmployee && (
              <label className="block">
                <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-gray-600 dark:text-gray-400">
                  Nhân viên
                </span>
                <select
                  value={selectedEmployeeId}
                  onChange={(event) => setSelectedEmployeeId(event.target.value)}
                  className="w-full rounded-lg border border-gray-300/80 bg-white px-4 py-2.5 text-sm text-gray-700 shadow-sm dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200"
                >
                  <option value="">Tất cả nhân viên</option>
                  {employeeOptions.map((row) => (
                    <option key={row.employeeId} value={row.employeeId}>
                      {formatEmployeeDisplayName(row)} ({row.employeeCode})
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
        </div>

        {error && <ErrorMessage message={error} className="mb-4" />}

        {isLoading ? (
          <div className="p-12 text-center text-gray-500 dark:text-gray-400">Đang chạy tổng kết năm...</div>
        ) : report ? (
          <div className="space-y-6">
            <div className="rounded-lg border border-blue-100 bg-blue-50/80 px-4 py-3 text-sm text-blue-900 dark:border-blue-900/40 dark:bg-blue-950/30 dark:text-blue-100">
              <p className="font-medium">{report.periodLabel}</p>
              <p className="mt-0.5 text-blue-800/90 dark:text-blue-200/90">
                Khung ngày: {formatDate(report.dateFrom)} – {formatDate(report.dateTo)}
                {report.runningYear ? ' · đang chạy đến hôm nay' : ''}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <SummaryCard label="Nhân viên" value={String(report.summary.employeeCount)} />
              <SummaryCard label="Có ngày làm" value={String(report.summary.employeesWithWork)} />
              <SummaryCard label="Ngày làm" value={String(report.summary.workDays)} />
              <SummaryCard label="Tiền công" value={formatCurrency(report.summary.workAmount)} />
              <SummaryCard label="Đã thanh toán" value={formatCurrency(report.summary.paidNet)} />
              <SummaryCard label="Chưa thanh toán" value={formatCurrency(report.summary.unpaidNet)} />
              <SummaryCard label="Giờ tăng ca" value={formatQty(report.summary.overtimeHours)} />
              <SummaryCard label="Lượng tăng ca" value={formatQty(report.summary.overtimeQuantity)} />
            </div>

            {!isEmployee && !selectedEmployeeId && (
              <div className={`overflow-hidden ${pageSurfaceClass}`}>
                <div className="border-b border-slate-200 px-4 py-3 dark:border-slate-700">
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Tổng kết theo nhân viên</h2>
                </div>
                {report.employees.length === 0 ? (
                  <p className="px-4 py-8 text-center text-sm text-gray-500">Không có nhân viên trong kỳ này.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-700">
                      <thead className="bg-gray-50 dark:bg-gray-800/80">
                        <tr>
                          <th className="px-3 py-3 text-left font-semibold">Nhân viên</th>
                          <th className="px-3 py-3 text-left font-semibold">Phòng ban</th>
                          <th className="px-3 py-3 text-right font-semibold">Ngày làm</th>
                          <th className="px-3 py-3 text-right font-semibold">Tiền công</th>
                          <th className="px-3 py-3 text-right font-semibold">Đã TT</th>
                          <th className="px-3 py-3 text-right font-semibold">Chưa TT</th>
                          <th className="px-3 py-3 text-right font-semibold print:hidden">Chi tiết</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                        {report.employees.map((row) => (
                          <tr key={row.employeeId} className="hover:bg-gray-50/80 dark:hover:bg-gray-800/40">
                            <td className="px-3 py-3">
                              <div className="font-medium text-slate-900 dark:text-slate-100">
                                {formatEmployeeDisplayName(row)}
                              </div>
                              <div className="text-xs text-slate-500">{row.employeeCode}</div>
                            </td>
                            <td className="px-3 py-3">{row.department || '—'}</td>
                            <td className="px-3 py-3 text-right">{row.workDays}</td>
                            <td className="px-3 py-3 text-right">{formatCurrency(row.workAmount)}</td>
                            <td className="px-3 py-3 text-right">{formatCurrency(row.paidNet)}</td>
                            <td className="px-3 py-3 text-right">{formatCurrency(row.unpaidNet)}</td>
                            <td className="px-3 py-3 text-right print:hidden">
                              <button
                                type="button"
                                onClick={() => setSelectedEmployeeId(row.employeeId)}
                                className="font-medium text-blue-600 hover:underline dark:text-blue-400"
                              >
                                Xem
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {selectedEmployee && <EmployeeYearDetail employee={selectedEmployee} showProfileLink={!isEmployee} />}
          </div>
        ) : null}
      </div>
    </Layout>
  );
};

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <div className={`p-4 ${pageSurfaceClass}`}>
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</p>
      <p className="mt-2 text-lg font-semibold text-slate-900 dark:text-slate-100">{value}</p>
    </div>
  );
}

function EmployeeYearDetail({
  employee,
  showProfileLink,
}: {
  employee: YearSummaryEmployeeRow;
  showProfileLink: boolean;
}) {
  return (
    <div className="space-y-4">
      <div className={`p-4 lg:p-5 ${pageSurfaceClass}`}>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              {formatEmployeeDisplayName(employee)}
            </h2>
            <p className="text-sm text-slate-500">
              {employee.employeeCode}
              {employee.department ? ` · ${employee.department}` : ''}
            </p>
          </div>
          {showProfileLink && (
            <Link
              to={`/employees/${employee.employeeId}`}
              className="text-sm font-medium text-blue-600 hover:underline print:hidden dark:text-blue-400"
            >
              Hồ sơ nhân viên
            </Link>
          )}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <MiniStat label="Ngày làm" value={String(employee.workDays)} />
          <MiniStat label="Số lượng" value={formatQty(employee.totalQuantity)} />
          <MiniStat label="Tiền công" value={formatCurrency(employee.workAmount)} />
          <MiniStat label="Loại sản phẩm" value={String(employee.productTypeCount)} />
          <MiniStat label="Giờ tăng ca" value={formatQty(employee.overtimeHours)} />
          <MiniStat label="Lượng tăng ca" value={formatQty(employee.overtimeQuantity)} />
          <MiniStat label="Đã thanh toán" value={formatCurrency(employee.paidNet)} />
          <MiniStat label="Chưa thanh toán" value={formatCurrency(employee.unpaidNet)} />
        </div>
      </div>

      <div className={`overflow-hidden ${pageSurfaceClass}`}>
        <div className="border-b border-slate-200 px-4 py-3 dark:border-slate-700">
          <h3 className="font-semibold text-slate-900 dark:text-slate-100">Theo tháng</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-800/80">
              <tr>
                <th className="px-3 py-3 text-left font-semibold">Tháng</th>
                <th className="px-3 py-3 text-right font-semibold">Ngày làm</th>
                <th className="px-3 py-3 text-right font-semibold">Số lượng</th>
                <th className="px-3 py-3 text-right font-semibold">Tiền công</th>
                <th className="px-3 py-3 text-right font-semibold">Giờ TC</th>
                <th className="px-3 py-3 text-right font-semibold">Đã TT</th>
                <th className="px-3 py-3 text-right font-semibold">Chưa TT</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {employee.months.map((month) => (
                <tr key={month.month}>
                  <td className="px-3 py-3">Tháng {month.month}</td>
                  <td className="px-3 py-3 text-right">{month.workDays}</td>
                  <td className="px-3 py-3 text-right">{formatQty(month.totalQuantity)}</td>
                  <td className="px-3 py-3 text-right">{formatCurrency(month.workAmount)}</td>
                  <td className="px-3 py-3 text-right">{formatQty(month.overtimeHours)}</td>
                  <td className="px-3 py-3 text-right">{formatCurrency(month.paidNet)}</td>
                  <td className="px-3 py-3 text-right">{formatCurrency(month.unpaidNet)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className={`overflow-hidden ${pageSurfaceClass}`}>
        <div className="border-b border-slate-200 px-4 py-3 dark:border-slate-700">
          <h3 className="font-semibold text-slate-900 dark:text-slate-100">Phiếu lương trong năm</h3>
        </div>
        {employee.salarySlips.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-gray-500">Chưa có phiếu lương trong kỳ này.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-800/80">
                <tr>
                  <th className="px-3 py-3 text-left font-semibold">Kỳ</th>
                  <th className="px-3 py-3 text-left font-semibold">Trạng thái</th>
                  <th className="px-3 py-3 text-right font-semibold">Lương</th>
                  <th className="px-3 py-3 text-right font-semibold">Phụ cấp</th>
                  <th className="px-3 py-3 text-right font-semibold">Ứng</th>
                  <th className="px-3 py-3 text-right font-semibold">Thực nhận</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {employee.salarySlips.map((slip) => (
                  <tr key={slip.id}>
                    <td className="px-3 py-3">
                      {slip.dateFrom && slip.dateTo
                        ? `${formatDate(slip.dateFrom)} – ${formatDate(slip.dateTo)}`
                        : `Tháng ${slip.month}/${slip.year}`}
                    </td>
                    <td className="px-3 py-3">{slip.status}</td>
                    <td className="px-3 py-3 text-right">{formatCurrency(slip.totalAmount)}</td>
                    <td className="px-3 py-3 text-right">{formatCurrency(slip.allowances)}</td>
                    <td className="px-3 py-3 text-right">{formatCurrency(slip.advancePayment)}</td>
                    <td className="px-3 py-3 text-right">{formatCurrency(slip.netAmount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-slate-50 px-3 py-2 dark:bg-slate-900/40">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">{value}</p>
    </div>
  );
}
