export type AppIconName =
  | 'brand'
  | 'dashboard'
  | 'employees'
  | 'workTypes'
  | 'overtime'
  | 'products'
  | 'materials'
  | 'records'
  | 'salary'
  | 'reports'
  | 'trophy'
  | 'workshop'
  | 'office'
  | 'qa'
  | 'paint'
  | 'calendar'
  | 'cash'
  | 'allowance'
  | 'advance'
  | 'slip'
  | 'craftWorkshop'
  | 'quote'
  | 'shipment'
  | 'dealer'
  | 'customer';

interface AppIconProps {
  name: AppIconName;
  className?: string;
}

export const AppIcon = ({ name, className = 'h-8 w-8' }: AppIconProps) => {
  switch (name) {
    case 'brand':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="6" y="6" width="36" height="36" rx="12" fill="#0EA5E9" />
          <path d="M16 30c2-8 6-14 8-16 2 2 6 8 8 16" fill="none" stroke="#E0F2FE" strokeWidth="3" strokeLinecap="round" />
          <path d="M18 28h12" stroke="#FDE68A" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="24" cy="16" r="3" fill="#FBBF24" />
        </svg>
      );
    case 'dashboard':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="7" y="7" width="15" height="15" rx="5" fill="#38BDF8" />
          <rect x="26" y="7" width="15" height="10" rx="4" fill="#2563EB" />
          <rect x="26" y="21" width="15" height="20" rx="5" fill="#0EA5E9" />
          <rect x="7" y="26" width="15" height="15" rx="5" fill="#1D4ED8" />
          <rect x="10" y="10" width="6" height="3" rx="1.5" fill="#E0F2FE" />
        </svg>
      );
    case 'employees':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="18" cy="16" r="6" fill="#38BDF8" />
          <path d="M8 36c1-7 5-10 10-10s9 3 10 10" fill="#0284C7" />
          <circle cx="32" cy="18" r="5" fill="#FBBF24" />
          <path d="M24 37c1-6 4-8 8-8s7 2 8 8" fill="#F59E0B" />
        </svg>
      );
    case 'workTypes':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="8" y="20" width="22" height="8" rx="3" fill="#64748B" transform="rotate(-35 19 24)" />
          <circle cx="32" cy="16" r="7" fill="#F97316" />
          <circle cx="32" cy="16" r="3" fill="#FFEDD5" />
          <rect x="14" y="30" width="20" height="6" rx="3" fill="#0EA5E9" />
        </svg>
      );
    case 'overtime':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="25" r="15" fill="#6366F1" />
          <circle cx="24" cy="25" r="10" fill="#E0E7FF" />
          <path d="M24 18v8l5 3" fill="none" stroke="#4338CA" strokeWidth="2.5" strokeLinecap="round" />
          <rect x="20" y="6" width="8" height="4" rx="2" fill="#818CF8" />
        </svg>
      );
    case 'products':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M8 18 24 10l16 8-16 8-16-8Z" fill="#38BDF8" />
          <path d="M8 18v14l16 8V26L8 18Z" fill="#0369A1" />
          <path d="M40 18v14l-16 8V26l16-8Z" fill="#0EA5E9" />
          <path d="M16 16h8" stroke="#E0F2FE" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'materials':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="7" y="20" width="16" height="18" rx="3" fill="#64748B" />
          <rect x="25" y="14" width="16" height="24" rx="3" fill="#0EA5E9" />
          <rect x="10" y="12" width="14" height="10" rx="3" fill="#94A3B8" />
          <rect x="28" y="18" width="6" height="3" rx="1.5" fill="#E0F2FE" />
        </svg>
      );
    case 'records':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="12" y="8" width="24" height="32" rx="5" fill="#0EA5E9" />
          <rect x="18" y="6" width="12" height="6" rx="2" fill="#0369A1" />
          <path d="M18 22h12M18 28h12M18 34h8" stroke="#E0F2FE" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="33" cy="34" r="6" fill="#22C55E" />
          <path d="M30.5 34.2 32.4 36l3.4-4" fill="none" stroke="white" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'salary':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="8" y="14" width="32" height="22" rx="5" fill="#16A34A" />
          <rect x="11" y="17" width="26" height="16" rx="3" fill="#BBF7D0" />
          <circle cx="24" cy="25" r="5" fill="#15803D" />
          <path d="M24 22.5v5M22 24h4" stroke="#DCFCE7" strokeWidth="1.6" strokeLinecap="round" />
          <rect x="14" y="10" width="20" height="5" rx="2" fill="#4ADE80" />
        </svg>
      );
    case 'reports':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="8" y="26" width="7" height="14" rx="2" fill="#38BDF8" />
          <rect x="20" y="16" width="7" height="24" rx="2" fill="#2563EB" />
          <rect x="32" y="10" width="7" height="30" rx="2" fill="#0EA5E9" />
          <path d="M10 20c6-2 10-8 16-8s8 4 12 2" fill="none" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'trophy':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M14 10h20v8a10 10 0 0 1-20 0v-8Z" fill="#F59E0B" />
          <path d="M14 14H9a5 5 0 0 0 5 8" fill="none" stroke="#FBBF24" strokeWidth="3" />
          <path d="M34 14h5a5 5 0 0 1-5 8" fill="none" stroke="#FBBF24" strokeWidth="3" />
          <rect x="21" y="27" width="6" height="7" rx="1" fill="#D97706" />
          <rect x="16" y="34" width="16" height="5" rx="2" fill="#B45309" />
          <circle cx="24" cy="17" r="3" fill="#FEF3C7" />
        </svg>
      );
    case 'workshop':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="6" y="14" width="36" height="7" rx="2" fill="#94A3B8" />
          <rect x="8" y="22" width="32" height="7" rx="2" fill="#64748B" />
          <rect x="10" y="30" width="28" height="7" rx="2" fill="#475569" />
          <rect x="6" y="14" width="36" height="3" rx="1.5" fill="#E2E8F0" />
        </svg>
      );
    case 'office':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="12" y="8" width="24" height="32" rx="4" fill="#38BDF8" />
          <rect x="17" y="14" width="5" height="5" rx="1" fill="#E0F2FE" />
          <rect x="26" y="14" width="5" height="5" rx="1" fill="#E0F2FE" />
          <rect x="17" y="23" width="5" height="5" rx="1" fill="#E0F2FE" />
          <rect x="26" y="23" width="5" height="5" rx="1" fill="#E0F2FE" />
          <rect x="21" y="32" width="6" height="8" rx="1" fill="#0369A1" />
        </svg>
      );
    case 'qa':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="11" y="8" width="26" height="32" rx="5" fill="#14B8A6" />
          <rect x="17" y="6" width="14" height="6" rx="2" fill="#0F766E" />
          <circle cx="24" cy="26" r="8" fill="#CCFBF1" />
          <path d="M20.5 26.2 23 28.6l5.2-6" fill="none" stroke="#0F766E" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'paint':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M12 16h24l-2 22a4 4 0 0 1-4 3.5H18a4 4 0 0 1-4-3.5L12 16Z" fill="#FB923C" />
          <ellipse cx="24" cy="16" rx="12" ry="4" fill="#FDBA74" />
          <path d="M18 16c1 4 3 6 6 6s5-2 6-6" fill="#F97316" />
          <rect x="22" y="8" width="4" height="8" rx="2" fill="#9A3412" />
        </svg>
      );
    case 'calendar':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="8" y="12" width="32" height="28" rx="6" fill="#38BDF8" />
          <rect x="8" y="12" width="32" height="9" rx="4" fill="#0369A1" />
          <rect x="15" y="8" width="4" height="8" rx="2" fill="#1D4ED8" />
          <rect x="29" y="8" width="4" height="8" rx="2" fill="#1D4ED8" />
          <rect x="14" y="26" width="6" height="6" rx="1.5" fill="#E0F2FE" />
          <rect x="23" y="26" width="6" height="6" rx="1.5" fill="#E0F2FE" />
        </svg>
      );
    case 'cash':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="7" y="16" width="34" height="18" rx="4" fill="#22C55E" />
          <circle cx="24" cy="25" r="5" fill="#DCFCE7" />
          <rect x="11" y="20" width="5" height="3" rx="1" fill="#BBF7D0" />
        </svg>
      );
    case 'allowance':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="15" fill="#F59E0B" />
          <path d="M24 14v20M18 20h9a4 4 0 0 1 0 8h-6" fill="none" stroke="#FFFBEB" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'advance':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="10" y="12" width="28" height="24" rx="6" fill="#F97316" />
          <path d="M18 24h12M24 18v12" stroke="#FFEDD5" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'craftWorkshop':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M8 22 24 10l16 12v16a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3V22Z" fill="#F59E0B" />
          <path d="M8 22 24 10l16 12" fill="#FBBF24" />
          <rect x="20" y="28" width="8" height="13" rx="1.5" fill="#92400E" />
          <circle cx="24" cy="24" r="4" fill="#FEF3C7" />
          <path d="M16 34c2-4 4-6 8-6s6 2 8 6" fill="none" stroke="#FFFBEB" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'quote':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="11" y="7" width="26" height="34" rx="5" fill="#0EA5E9" />
          <rect x="16" y="14" width="16" height="3" rx="1.5" fill="#E0F2FE" />
          <rect x="16" y="21" width="12" height="3" rx="1.5" fill="#BAE6FD" />
          <rect x="16" y="28" width="14" height="3" rx="1.5" fill="#BAE6FD" />
          <circle cx="31" cy="34" r="7" fill="#F59E0B" />
          <path d="M31 30.5v7M28.5 32.2h3.6a1.6 1.6 0 0 1 0 3.2h-2.4" fill="none" stroke="#FFFBEB" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'customer':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="16" r="7" fill="#2563EB" />
          <path d="M10 38c1.5-8 7-12 14-12s12.5 4 14 12" fill="#93C5FD" />
          <circle cx="24" cy="16" r="3" fill="#DBEAFE" />
        </svg>
      );
    case 'dealer':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="8" y="16" width="32" height="22" rx="5" fill="#0F766E" />
          <path d="M8 24h32" stroke="#99F6E4" strokeWidth="2" />
          <path d="M16 16V12a8 8 0 0 1 16 0v4" fill="none" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
          <circle cx="24" cy="29" r="3" fill="#FDE68A" />
          <rect x="21" y="31" width="6" height="5" rx="1.5" fill="#134E4A" />
        </svg>
      );
    case 'shipment':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="6" y="18" width="24" height="16" rx="3" fill="#0EA5E9" />
          <path d="M30 22h7l5 6v6h-12V22Z" fill="#0369A1" />
          <circle cx="14" cy="36" r="3.5" fill="#0F172A" />
          <circle cx="34" cy="36" r="3.5" fill="#0F172A" />
          <rect x="10" y="22" width="10" height="6" rx="1.5" fill="#E0F2FE" />
          <path d="M18 12h12" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M26 8l6 4-6 4" fill="none" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'slip':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M14 8h16l6 6v26H14V8Z" fill="#94A3B8" />
          <path d="M30 8v6h6" fill="#CBD5E1" />
          <path d="M19 22h12M19 28h12M19 34h8" stroke="#F8FAFC" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
  }
};
