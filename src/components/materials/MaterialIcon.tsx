import type { MaterialType } from '../../services/material.service';

export const MATERIAL_THEME: Record<
  MaterialType,
  { label: string; unitLabel: string; accent: string; soft: string; ring: string; text: string }
> = {
  steel: {
    label: 'Sắt',
    unitLabel: 'Kg',
    accent: 'from-slate-500 to-slate-700',
    soft: 'bg-slate-100 dark:bg-slate-800',
    ring: 'ring-slate-300',
    text: 'text-slate-700 dark:text-slate-200',
  },
  gas: {
    label: 'Khí',
    unitLabel: 'Bình',
    accent: 'from-sky-400 to-blue-600',
    soft: 'bg-sky-50 dark:bg-sky-950/40',
    ring: 'ring-sky-300',
    text: 'text-sky-700 dark:text-sky-200',
  },
  chemical: {
    label: 'Hóa chất',
    unitLabel: 'Lít',
    accent: 'from-teal-400 to-emerald-600',
    soft: 'bg-emerald-50 dark:bg-emerald-950/40',
    ring: 'ring-emerald-300',
    text: 'text-emerald-700 dark:text-emerald-200',
  },
  paint: {
    label: 'Sơn',
    unitLabel: 'Thùng',
    accent: 'from-orange-400 to-rose-500',
    soft: 'bg-orange-50 dark:bg-orange-950/40',
    ring: 'ring-orange-300',
    text: 'text-orange-700 dark:text-orange-200',
  },
  welding_rod: {
    label: 'Que hàn',
    unitLabel: 'Cuộn',
    accent: 'from-amber-400 to-yellow-600',
    soft: 'bg-amber-50 dark:bg-amber-950/40',
    ring: 'ring-amber-300',
    text: 'text-amber-800 dark:text-amber-200',
  },
};

interface MaterialIconProps {
  type: MaterialType;
  className?: string;
}

export const MaterialIcon = ({ type, className = 'h-8 w-8' }: MaterialIconProps) => {
  if (type === 'steel') {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
        <rect x="6" y="14" width="36" height="7" rx="2" fill="#94A3B8" />
        <rect x="8" y="22" width="32" height="7" rx="2" fill="#64748B" />
        <rect x="10" y="30" width="28" height="7" rx="2" fill="#475569" />
        <rect x="6" y="14" width="36" height="3" rx="1.5" fill="#E2E8F0" />
      </svg>
    );
  }
  if (type === 'gas') {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
        <rect x="18" y="6" width="12" height="5" rx="2" fill="#1D4ED8" />
        <rect x="21" y="4" width="6" height="4" rx="1.5" fill="#93C5FD" />
        <rect x="14" y="11" width="20" height="30" rx="8" fill="#38BDF8" />
        <rect x="17" y="15" width="6" height="20" rx="3" fill="#E0F2FE" opacity="0.8" />
        <rect x="16" y="38" width="16" height="4" rx="2" fill="#0369A1" />
      </svg>
    );
  }
  if (type === 'chemical') {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
        <path d="M18 8h12l2 6H16l2-6Z" fill="#0F766E" />
        <rect x="12" y="14" width="24" height="28" rx="6" fill="#14B8A6" />
        <rect x="16" y="22" width="16" height="12" rx="3" fill="#CCFBF1" />
        <circle cx="24" cy="28" r="3" fill="#0F766E" />
      </svg>
    );
  }
  if (type === 'paint') {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
        <path d="M12 16h24l-2 22a4 4 0 0 1-4 3.5H18a4 4 0 0 1-4-3.5L12 16Z" fill="#FB923C" />
        <ellipse cx="24" cy="16" rx="12" ry="4" fill="#FDBA74" />
        <path d="M18 16c1 4 3 6 6 6s5-2 6-6" fill="#F97316" />
        <rect x="22" y="8" width="4" height="8" rx="2" fill="#9A3412" />
        <circle cx="30" cy="28" r="2.5" fill="#FFF7ED" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <circle cx="24" cy="24" r="15" fill="#F59E0B" />
      <circle cx="24" cy="24" r="9" fill="#FEF3C7" />
      <circle cx="24" cy="24" r="4" fill="#B45309" />
      <path d="M24 9c8 2 14 8 15 16" fill="none" stroke="#92400E" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M9 24c1-7 6-13 14-15" fill="none" stroke="#FDE68A" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
};
