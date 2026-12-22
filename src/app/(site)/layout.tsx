import SiteFooter from '@/app/_components/site/footer/section';
import SiteHeader from '@/app/_components/site/header';
import MacGptSearchLayer from '@/app/_components/site/mac-gpt-search';
import { ScrollDirectionProvider } from '@/app/_providers/scroll-direction-provider';
import { ViewportProvider } from '@/app/_providers/viewport-provider';
import Spacer from '@/app/_components/common/spacer';
// import QuickReservationForm from '@/app/_components/site/quick-reservation-form';

export default function SiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <ViewportProvider>
      <ScrollDirectionProvider>
        <SiteHeader />
        <Spacer type="mobile-content-header" />
        {/* <QuickReservationForm /> */}
      </ScrollDirectionProvider>
      <MacGptSearchLayer />
      <main>{children}</main>
      <SiteFooter />
    </ViewportProvider>
  );
}
