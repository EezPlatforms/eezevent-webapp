import PageFrame from '../../components/PageFrame';
import VendorAnalyticsPage from '../../views/VendorAnalyticsPage';
export const metadata = { title: 'Vendor analytics', robots: { index: false, follow: false } };
export default function Page() {
  return <PageFrame contentSx={{ py: { xs: 3, md: 4 } }}><VendorAnalyticsPage /></PageFrame>;
}
