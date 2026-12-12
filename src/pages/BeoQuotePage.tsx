import { Layout } from '../components/layout/Layout';
import { PageHero, pageSurfaceClass } from '../components/layout/PageHero';
import { AppIcon } from '../components/icons/AppIcon';

export const BeoQuotePage = () => (
  <Layout>
    <div className="pt-2 lg:pt-6">
      <PageHero
        crumbs={[
          { label: 'Trang chủ', to: '/dashboard' },
          { label: 'Xưởng thủ công' },
          { label: 'Báo giá' },
        ]}
        eyebrow="Xưởng thủ công"
        title="Báo giá"
        description="Lập báo giá cho khách của xưởng thủ công."
        icon={<AppIcon name="quote" className="h-10 w-10" />}
      />

      <div className={`${pageSurfaceClass} px-4 py-8 text-center sm:px-6`}>
        <p className="text-base font-semibold text-slate-900 dark:text-slate-100">Chưa có báo giá</p>
        <p className="mt-2 text-sm text-slate-500">Các báo giá của xưởng thủ công sẽ hiện ở đây.</p>
      </div>
    </div>
  </Layout>
);
