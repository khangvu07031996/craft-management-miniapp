import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRightIcon } from '@heroicons/react/24/outline';

export interface PageCrumb {
  label: string;
  to?: string;
}

export const heroPrimaryAction =
  'inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-white px-4 text-sm font-semibold text-blue-800 shadow-sm hover:bg-sky-50 sm:w-auto';

export const heroSecondaryAction =
  'inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-white/10 px-4 text-sm font-semibold text-white hover:bg-white/20 sm:w-auto';

export const pageSurfaceClass =
  'rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800';

interface PageHeroProps {
  crumbs: PageCrumb[];
  eyebrow: string;
  title: string;
  description?: string;
  icon?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
}

export const PageHero = ({ crumbs, eyebrow, title, description, icon, actions, children }: PageHeroProps) => (
  <>
    <div className="mb-4 flex items-center gap-1.5 overflow-x-auto text-xs text-slate-500 sm:text-sm">
      {crumbs.map((crumb, index) => (
        <span key={`${crumb.label}-${index}`} className="flex items-center gap-1.5">
          {index > 0 && <ChevronRightIcon className="h-4 w-4 flex-shrink-0" />}
          {crumb.to ? (
            <Link to={crumb.to} className="whitespace-nowrap hover:text-slate-700 dark:hover:text-slate-300">
              {crumb.label}
            </Link>
          ) : (
            <span className="whitespace-nowrap font-medium text-slate-900 dark:text-slate-100">{crumb.label}</span>
          )}
        </span>
      ))}
    </div>

    <div className="mb-5 overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-blue-900 to-sky-700 p-4 text-white shadow-lg shadow-blue-900/20 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          {icon && (
            <span className="inline-flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl bg-white/15">
              {icon}
            </span>
          )}
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sky-200">{eyebrow}</p>
            <h1 className="mt-1 break-words text-2xl font-bold lg:text-3xl">{title}</h1>
            {description && <p className="mt-2 max-w-2xl text-sm text-sky-100">{description}</p>}
          </div>
        </div>
        {actions && <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">{actions}</div>}
      </div>
      {children}
    </div>
  </>
);
