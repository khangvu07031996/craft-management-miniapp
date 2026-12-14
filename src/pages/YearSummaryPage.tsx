import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { workReportService } from '../services/work.service';
import { formatEmployeeDisplayName } from '../utils/employeeDisplayName';
import { buildYearStorySlides, conferYearTitle } from '../utils/yearStory';
import { isSteelWorkshopDepartment, STEEL_WORKSHOP_DEPARTMENT } from '../utils/yearSummary';
import { useYearStoryAudio } from '../hooks/useYearStoryAudio';
import { useYearSummaryVisibility } from '../hooks/useYearSummaryVisibility';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { fetchEmployees } from '../store/slices/employeeSlice';
import { Layout } from '../components/layout/Layout';
import { PageHero, pageSurfaceClass } from '../components/layout/PageHero';
import { AppIcon } from '../components/icons/AppIcon';
import { UserRole } from '../types/auth.types';
import type { YearSummaryEmployeeRow, YearSummaryReport } from '../types/work.types';

export const YearSummaryPage = () => {
  const navigate = useNavigate();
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
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(
    isEmployee ? user?.employeeId || '' : searchParams.get('employeeId') || ''
  );
  const [report, setReport] = useState<YearSummaryReport | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [slideIndex, setSlideIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const visibility = useYearSummaryVisibility();
  const [isUpdatingPublish, setIsUpdatingPublish] = useState(false);

  const loadReport = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await workReportService.getYearSummaryReport({
        year,
        department: STEEL_WORKSHOP_DEPARTMENT,
        employeeId: isEmployee ? user?.employeeId : selectedEmployeeId || undefined,
      });
      setReport(data);
    } catch (err: unknown) {
      const msg =
        err && typeof err === 'object' && 'response' in err
          ? (err as { response?: { data?: { message?: string } } }).response?.data?.message
          : undefined;
      setError(msg || (err instanceof Error ? err.message : 'Không mở được hành trình năm'));
      setReport(null);
    } finally {
      setIsLoading(false);
    }
  }, [year, isEmployee, user?.employeeId, selectedEmployeeId]);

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
    if (!isEmployee && selectedEmployeeId) next.set('employeeId', selectedEmployeeId);
    setSearchParams(next, { replace: true });
  }, [year, selectedEmployeeId, isEmployee, setSearchParams]);

  const storyEmployee = useMemo(() => {
    if (!report) return null;
    if (isEmployee) return report.employees[0] || null;
    if (!selectedEmployeeId) return null;
    return report.employees.find((row) => row.employeeId === selectedEmployeeId) || report.employees[0] || null;
  }, [report, isEmployee, selectedEmployeeId]);

  const slides = useMemo(() => {
    if (!report || !storyEmployee) return [];
    return buildYearStorySlides(report, storyEmployee);
  }, [report, storyEmployee]);

  const storyVisible = Boolean(!isLoading && !error && storyEmployee && slides.length > 0);
  const storyAudio = useYearStoryAudio(storyVisible);

  useEffect(() => {
    setSlideIndex(0);
    setPlaying(true);
  }, [storyEmployee?.employeeId, year]);

  useEffect(() => {
    if (!playing || slides.length === 0) return;
    const timer = window.setTimeout(() => {
      setSlideIndex((current) => {
        if (current >= slides.length - 1) {
          setPlaying(false);
          return current;
        }
        return current + 1;
      });
    }, 5200);
    return () => window.clearTimeout(timer);
  }, [playing, slideIndex, slides.length]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!storyEmployee) return;
      if (event.key === 'ArrowRight' || event.key === ' ') {
        event.preventDefault();
        setSlideIndex((current) => Math.min(current + 1, Math.max(slides.length - 1, 0)));
      }
      if (event.key === 'ArrowLeft') {
        setSlideIndex((current) => Math.max(current - 1, 0));
      }
      if (event.key === 'Escape') {
        navigate(isEmployee ? '/work/records' : '/work/year-summary');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [storyEmployee, slides.length, navigate, isEmployee]);

  const closeTo = isEmployee ? '/work/records' : '/work/year-summary';

  const handleTogglePublished = async () => {
    if (isEmployee || isUpdatingPublish) return;
    setIsUpdatingPublish(true);
    try {
      const next = await workReportService.updateYearSummarySettings(!visibility.isPublished);
      visibility.setSettings(next);
    } catch (err: unknown) {
      const msg =
        err && typeof err === 'object' && 'response' in err
          ? (err as { response?: { data?: { message?: string } } }).response?.data?.message
          : undefined;
      setError(msg || (err instanceof Error ? err.message : 'Không cập nhật được cờ công khai'));
    } finally {
      setIsUpdatingPublish(false);
    }
  };
  const slide = slides[slideIndex];

  const goNext = () => setSlideIndex((current) => Math.min(current + 1, Math.max(slides.length - 1, 0)));
  const goPrev = () => setSlideIndex((current) => Math.max(current - 1, 0));

  if (isLoading) {
    return (
      <div className="year-story-shell flex min-h-[100dvh] items-center justify-center bg-[#12081f] px-6 text-center text-white">
        <div>
          <p className="text-sm uppercase tracking-[0.3em] text-amber-200/80">Nhìn lại năm</p>
          <p className="mt-3 text-2xl font-semibold">Đang mở hành trình của bạn...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="year-story-shell flex min-h-[100dvh] flex-col items-center justify-center bg-[#12081f] px-6 text-center text-white">
        <p className="text-lg">{error}</p>
        <Link to={closeTo} className="mt-6 rounded-full bg-white px-5 py-2 text-sm font-semibold text-slate-900">
          Quay lại
        </Link>
      </div>
    );
  }

  if (!isEmployee && !selectedEmployeeId) {
    const steelEmployees = (report?.employees || []).filter((row) => isSteelWorkshopDepartment(row.department));
    const fallbackSteelEmployees = employees
      .filter((row) => isSteelWorkshopDepartment(row.department))
      .map((row) => ({
        employeeId: row.id,
        firstName: row.firstName,
        lastName: row.lastName,
        employeeCode: row.employeeId,
        department: row.department,
      }));

    return (
      <Layout>
        <AdminStoryPicker
          year={year}
          onYearChange={setYear}
          employees={steelEmployees}
          fallbackEmployees={fallbackSteelEmployees}
          isPublished={visibility.isPublished}
          isUpdatingPublish={isUpdatingPublish || visibility.isLoading}
          onTogglePublished={() => {
            void handleTogglePublished();
          }}
          onPick={(id) => setSelectedEmployeeId(id)}
        />
      </Layout>
    );
  }

  if (!storyEmployee || !slide) {
    return (
      <div className="year-story-shell flex min-h-[100dvh] flex-col items-center justify-center bg-[#12081f] px-6 text-center text-white">
        <p>Chưa có hành trình để kể trong năm này.</p>
        <Link to={closeTo} className="mt-6 rounded-full bg-white px-5 py-2 text-sm font-semibold text-slate-900">
          Quay lại
        </Link>
      </div>
    );
  }

  const title = conferYearTitle(storyEmployee);

  return (
    <div className={`year-story-shell relative min-h-[100dvh] overflow-hidden bg-gradient-to-br ${slide.palette} text-white`}>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.18),transparent_42%)]" />
      <div className="relative z-10 flex min-h-[100dvh] flex-col px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))]">
        <div className="flex gap-1">
          {slides.map((item, index) => (
            <div key={item.kind} className="h-1 flex-1 overflow-hidden rounded-full bg-white/25">
              <div
                className={`h-full rounded-full bg-white transition-all duration-300 ${
                  index < slideIndex ? 'w-full' : index === slideIndex ? (playing ? 'year-story-progress w-full' : 'w-full') : 'w-0'
                }`}
              />
            </div>
          ))}
        </div>

        <div className="relative z-30 mt-4 flex items-center justify-between gap-2 text-sm">
          <button
            type="button"
            onClick={() => {
              storyAudio.stop();
              if (!isEmployee) {
                setSelectedEmployeeId('');
                setPlaying(true);
                return;
              }
              navigate(closeTo);
            }}
            className="rounded-full bg-black/20 px-3 py-1.5 font-medium backdrop-blur"
          >
            Đóng
          </button>
          <p className="text-xs uppercase tracking-[0.24em] text-white/70">{report?.year}</p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={storyAudio.toggleMuted}
              className="rounded-full bg-black/20 px-3 py-1.5 font-medium backdrop-blur"
              aria-label={storyAudio.muted ? 'Bật nhạc' : 'Tắt nhạc'}
            >
              {storyAudio.muted ? 'Bật nhạc' : 'Tắt nhạc'}
            </button>
            <button
              type="button"
              onClick={() => setPlaying((value) => !value)}
              className="rounded-full bg-black/20 px-3 py-1.5 font-medium backdrop-blur"
            >
              {playing ? 'Tạm dừng' : 'Tự chạy'}
            </button>
          </div>
        </div>

        <button
          type="button"
          aria-label="Slide trước"
          onClick={goPrev}
          className="absolute inset-y-24 left-0 z-20 w-[28%]"
        />
        <button
          type="button"
          aria-label="Slide tiếp"
          onClick={goNext}
          className="absolute inset-y-24 right-0 z-20 w-[72%]"
        />

        <div className="relative z-10 flex flex-1 flex-col justify-center py-8">
          <p className="year-story-fade text-xs font-semibold uppercase tracking-[0.28em] text-amber-100/90">{slide.kicker}</p>
          <h1 className="year-story-rise mt-4 max-w-xl text-4xl font-black leading-[1.05] tracking-tight sm:text-5xl">
            {slide.title}
          </h1>
          {slide.stat && (
            <div className="year-story-rise mt-8">
              <p className="text-6xl font-black tracking-tight sm:text-7xl">{slide.stat}</p>
              {slide.statLabel && <p className="mt-2 text-base text-white/80">{slide.statLabel}</p>}
            </div>
          )}
          <p className="year-story-fade mt-6 max-w-md text-lg leading-relaxed text-white/90">{slide.body}</p>

          {slide.kind === 'recap' && (
            <div className="year-story-rise mt-8 rounded-[2rem] border border-white/15 bg-black/25 p-5 backdrop-blur">
              <p className="text-sm text-white/70">{formatEmployeeDisplayName(storyEmployee)}</p>
              <p className="mt-1 text-2xl font-bold">{title.title}</p>
              <div className="mt-4 grid grid-cols-3 gap-3 text-center">
                <RecapStat label="Ngày làm" value={String(storyEmployee.workDays)} />
                <RecapStat label="Sản phẩm" value={String(Math.round(storyEmployee.totalQuantity))} />
                <RecapStat label="Tăng ca" value={String(Math.round(storyEmployee.overtimeQuantity))} />
              </div>
              <p className="mt-4 text-sm text-amber-100">Cảm ơn bạn đã làm nên năm này.</p>
            </div>
          )}
        </div>

        <div className="relative z-30 flex items-center justify-between text-sm text-white/70">
          <span>
            {slideIndex + 1}/{slides.length}
          </span>
          <span>{storyAudio.muted ? 'Nhạc đang tắt' : storyAudio.playing ? 'Đang phát nhạc nền' : 'Chạm để bật nhạc'}</span>
        </div>
      </div>
    </div>
  );
};

function RecapStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white/10 px-2 py-3">
      <p className="text-lg font-bold">{value}</p>
      <p className="text-[11px] uppercase tracking-wide text-white/70">{label}</p>
    </div>
  );
}

function AdminStoryPicker({
  year,
  onYearChange,
  employees,
  fallbackEmployees,
  isPublished,
  isUpdatingPublish,
  onTogglePublished,
  onPick,
}: {
  year: number;
  onYearChange: (year: number) => void;
  employees: YearSummaryEmployeeRow[];
  fallbackEmployees: Array<{
    employeeId: string;
    firstName: string;
    lastName: string;
    employeeCode: string;
    department?: string | null;
  }>;
  isPublished: boolean;
  isUpdatingPublish: boolean;
  onTogglePublished: () => void;
  onPick: (id: string) => void;
}) {
  const rows = employees.length
    ? employees
    : fallbackEmployees.map((row) => ({
        ...row,
        department: row.department || null,
        workDays: 0,
        totalQuantity: 0,
      }));

  return (
    <div className="pt-2 lg:pt-6">
      <PageHero
        crumbs={[
          { label: 'Trang chủ', to: '/dashboard' },
          { label: 'Xưởng sắt' },
          { label: 'Nhìn lại năm' },
        ]}
        eyebrow="Xưởng sắt"
        title="Nhìn lại năm"
        description="Admin xem trước hành trình của từng nhân viên. Bật công khai khi muốn từng người tự mở câu chuyện của mình."
        icon={<AppIcon name="calendar" className="h-10 w-10" />}
        actions={
          <label className="inline-flex min-h-12 items-center gap-2 rounded-2xl bg-white/10 px-4 text-sm font-semibold text-white">
            Năm
            <input
              type="number"
              value={year}
              onChange={(event) => {
                const next = parseInt(event.target.value, 10);
                if (Number.isInteger(next)) onYearChange(next);
              }}
              className="w-20 rounded-xl border border-white/20 bg-white/10 px-3 py-1 text-center text-white"
            />
          </label>
        }
      />

      <div className={`mb-4 p-4 lg:p-5 ${pageSurfaceClass}`}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {isPublished ? 'Đang công khai cho nhân viên xưởng sắt' : 'Chưa công khai'}
            </p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {isPublished
                ? 'Mỗi nhân viên xưởng sắt có thể tự mở hành trình năm của chính mình.'
                : 'Hiện chỉ admin xem được tab này. Nhân viên chưa thấy và chưa mở được hành trình.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onTogglePublished}
            disabled={isUpdatingPublish}
            className={`inline-flex min-h-11 items-center justify-center rounded-2xl px-4 text-sm font-semibold text-white disabled:opacity-60 ${
              isPublished ? 'bg-slate-700 hover:bg-slate-800' : 'bg-blue-600 hover:bg-blue-700'
            }`}
          >
            {isUpdatingPublish ? 'Đang lưu...' : isPublished ? 'Tắt công khai' : 'Công khai cho nhân viên'}
          </button>
        </div>
      </div>

      <div className={`${pageSurfaceClass} overflow-hidden`}>
        <div className="border-b border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">
          Nhân viên xưởng sắt
        </div>
        {rows.length === 0 ? (
          <p className="px-4 py-8 text-sm text-slate-500">Chưa có nhân viên xưởng sắt để mở hành trình.</p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-700">
            {rows.map((row) => (
              <button
                key={row.employeeId}
                type="button"
                onClick={() => onPick(row.employeeId)}
                className="flex w-full items-center justify-between px-4 py-4 text-left hover:bg-slate-50 dark:hover:bg-slate-700/40"
              >
                <span>
                  <span className="block font-semibold text-slate-900 dark:text-slate-100">{formatEmployeeDisplayName(row)}</span>
                  <span className="text-sm text-slate-500">
                    {row.employeeCode}
                    {row.department ? ` · ${row.department}` : ''}
                  </span>
                </span>
                <span className="text-sm font-semibold text-blue-700 dark:text-blue-300">Mở story</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
