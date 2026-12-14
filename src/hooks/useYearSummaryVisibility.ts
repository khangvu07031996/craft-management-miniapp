import { useCallback, useEffect, useState } from 'react';
import { workReportService } from '../services/work.service';
import { useAppSelector } from '../store/hooks';
import { UserRole } from '../types/auth.types';
import type { YearSummarySettings } from '../types/work.types';

const EMPTY_SETTINGS: YearSummarySettings = {
  department: 'Xưởng sắt',
  isPublished: false,
  canView: false,
};

export function useYearSummaryVisibility() {
  const { user, isAuthenticated } = useAppSelector((state) => state.auth);
  const shouldLoad = Boolean(
    isAuthenticated && user && (user.role === UserRole.ADMIN || user.role === UserRole.EMPLOYEE)
  );
  const [settings, setSettings] = useState<YearSummarySettings>(
    user?.role === UserRole.ADMIN ? { ...EMPTY_SETTINGS, canView: true } : EMPTY_SETTINGS
  );
  const [isLoading, setIsLoading] = useState(shouldLoad);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!shouldLoad) {
      setSettings(EMPTY_SETTINGS);
      setIsLoading(false);
      return EMPTY_SETTINGS;
    }
    setIsLoading(true);
    setError(null);
    try {
      const next = await workReportService.getYearSummarySettings();
      setSettings(next);
      return next;
    } catch (err: unknown) {
      const fallback = user?.role === UserRole.ADMIN ? { ...EMPTY_SETTINGS, canView: true } : EMPTY_SETTINGS;
      setSettings(fallback);
      setError(err instanceof Error ? err.message : 'Không đọc được cấu hình nhìn lại năm');
      return fallback;
    } finally {
      setIsLoading(false);
    }
  }, [shouldLoad, user?.role]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return {
    settings,
    isPublished: settings.isPublished,
    canView: settings.canView,
    isLoading,
    error,
    refresh,
    setSettings,
  };
}
